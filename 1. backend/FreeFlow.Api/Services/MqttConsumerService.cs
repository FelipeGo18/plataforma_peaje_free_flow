using FreeFlow.Core.DTOs.Transitos;
using FreeFlow.Core.Interfaces;
using Microsoft.AspNetCore.SignalR;
using FreeFlow.Api.Hubs;
using MQTTnet;
using MQTTnet.Client;
using System.Security.Cryptography.X509Certificates;
using System.Text;
using System.Text.Json;

namespace FreeFlow.Api.Services
{
    public class MqttConsumerService : BackgroundService
    {
        private readonly ILogger<MqttConsumerService> _logger;
        private readonly IServiceScopeFactory _scopeFactory;
        private readonly IHubContext<TransitosHub> _hub;
        private readonly IConfiguration _config;

        // Deduplicación: evitar doble cobro si llegan RFID + cámara del mismo vehículo en <5s
        private readonly Dictionary<string, DateTime> _ultimoProcesado = new();
        private static readonly TimeSpan VENTANA_PRIORIDAD = TimeSpan.FromSeconds(10);

        public MqttConsumerService(
            ILogger<MqttConsumerService> logger,
            IServiceScopeFactory scopeFactory,
            IHubContext<TransitosHub> hub,
            IConfiguration config)
        {
            _logger    = logger;
            _scopeFactory = scopeFactory;
            _hub       = hub;
            _config    = config;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            var enabled  = bool.Parse(_config["Mqtt:Enabled"] ?? "true");
            var host     = _config["Mqtt:Host"]     ?? "localhost";
            var port     = int.Parse(_config["Mqtt:Port"] ?? "1883");
            var clientId = _config["Mqtt:ClientId"] ?? "freeflow-backend";
            var username = _config["Mqtt:Username"];
            var password = _config["Mqtt:Password"];
            var useTls   = bool.Parse(_config["Mqtt:UseTls"] ?? "false");
            // AWS IoT Core: certificados en base64 (o PEM directo)
            var clientCertB64 = _config["Mqtt:ClientCertPem"];
            var privateKeyB64 = _config["Mqtt:PrivateKeyPem"];

            if (!enabled || string.IsNullOrWhiteSpace(host))
            {
                _logger.LogInformation("[MQTT] Servicio deshabilitado (Mqtt:Enabled=false). No se intentará conexión.");
                return;
            }

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    var factory = new MqttFactory();
                    using var mqttClient = factory.CreateMqttClient();

                    var optionsBuilder = new MqttClientOptionsBuilder()
                        .WithClientId(clientId)
                        .WithTcpServer(host, port)
                        .WithCleanSession();

                    // Autenticación usuario/contraseña (HiveMQ Cloud, etc.)
                    if (!string.IsNullOrWhiteSpace(username) && !string.IsNullOrWhiteSpace(password))
                        optionsBuilder = optionsBuilder.WithCredentials(username, password);

                    // TLS con certificados X.509 (AWS IoT Core)
                    if (useTls)
                    {
                        optionsBuilder = optionsBuilder.WithTlsOptions(o =>
                        {
                            o.UseTls();
                            o.WithCertificateValidationHandler(_ => true); // Confiar en cert de AWS

                            if (!string.IsNullOrWhiteSpace(clientCertB64) && !string.IsNullOrWhiteSpace(privateKeyB64))
                            {
                                var certPem = DecodePem(clientCertB64);
                                var keyPem  = DecodePem(privateKeyB64);
                                var cert    = X509Certificate2.CreateFromPem(certPem, keyPem);
                                // En Windows necesita exportar/reimportar para cargar la clave privada
                                cert = new X509Certificate2(cert.Export(X509ContentType.Pkcs12));
                                o.WithClientCertificates(new X509CertificateCollection { cert });
                                _logger.LogInformation("[MQTT] Usando certificado X.509 (AWS IoT Core)");
                            }
                        });
                    }

                    var options = optionsBuilder.Build();

                    mqttClient.ApplicationMessageReceivedAsync += OnMessageReceived;

                    await mqttClient.ConnectAsync(options, stoppingToken);
                    _logger.LogInformation("[MQTT] Conectado al broker {Host}:{Port}", host, port);

                    await mqttClient.SubscribeAsync("freeflow/rfid",   MQTTnet.Protocol.MqttQualityOfServiceLevel.AtLeastOnce);
                    await mqttClient.SubscribeAsync("freeflow/camara", MQTTnet.Protocol.MqttQualityOfServiceLevel.AtLeastOnce);
                    _logger.LogInformation("[MQTT] Suscrito a freeflow/rfid y freeflow/camara");

                    // Mantener conexión viva hasta que se cancele o se desconecte
                    while (!stoppingToken.IsCancellationRequested && mqttClient.IsConnected)
                    {
                        await Task.Delay(1000, stoppingToken);
                    }

                    await mqttClient.DisconnectAsync();
                }
                catch (OperationCanceledException)
                {
                    break;
                }
                catch (Exception ex)
                {
                    _logger.LogWarning("[MQTT] Error de conexión: {Msg}. Reintentando en 5s...", ex.Message);
                    await Task.Delay(5000, stoppingToken);
                }
            }
        }

        private async Task OnMessageReceived(MqttApplicationMessageReceivedEventArgs e)
        {
            var topic   = e.ApplicationMessage.Topic;
            var payload = Encoding.UTF8.GetString(e.ApplicationMessage.PayloadSegment);

            _logger.LogDebug("[MQTT] Mensaje en {Topic}: {Payload}", topic, payload);

            try
            {
                if (topic == "freeflow/rfid")
                    await ProcesarRfid(payload);
                else if (topic == "freeflow/camara")
                    await ProcesarCamara(payload);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "[MQTT] Error procesando mensaje en topic {Topic}", topic);
            }
        }

        private async Task ProcesarRfid(string payload)
        {
            var msg = JsonSerializer.Deserialize<RfidMqttMessage>(payload, JsonOpts);
            if (msg == null || string.IsNullOrWhiteSpace(msg.Epc)) return;

            var epc = msg.Epc.Trim().ToUpperInvariant();

            // Ventana de prioridad: si ya se procesó este pórtico recientemente por cámara, RFID tiene prioridad
            // (no ignoramos — procesamos siempre que no sea duplicado exacto)
            var claveDedup = $"rfid:{epc}:{msg.PorticoId}";
            if (EsDuplicado(claveDedup)) return;

            _logger.LogInformation("[MQTT] RFID recibido: EPC={Epc} Portico={Portico}", epc, msg.PorticoId);

            using var scope = _scopeFactory.CreateScope();
            var service = scope.ServiceProvider.GetRequiredService<ITransitosService>();

            var dto = new TransitoRfidRequestDto
            {
                RfidTag   = epc,
                PorticoId = msg.PorticoId ?? "portico-norte-1",
                Timestamp = DateTime.UtcNow
            };

            var result = await service.ProcesarRfidAsync(dto);

            // Marcar este pórtico como 'procesado por RFID' para que ProcesarCamara lo ignore
            lock (_lockDedup)
            {
                _ultimoProcesado[$"rfid-portico:{msg.PorticoId}"] = DateTime.UtcNow;
            }

            await _hub.Clients.Group("operadores").SendAsync("NuevoTransito", result);
            _logger.LogInformation("[MQTT] RFID procesado: Placa={Placa} Estado={Estado}", result.Placa, result.Estado);
        }

        private async Task ProcesarCamara(string payload)
        {
            var msg = JsonSerializer.Deserialize<CamaraMqttMessage>(payload, JsonOpts);
            if (msg == null || string.IsNullOrWhiteSpace(msg.Placa)) return;

            var placa = msg.Placa.Trim().ToUpperInvariant();

            // Si el mismo pórtico ya fue procesado por RFID en los últimos 5s → ignorar cámara (evitar doble cobro)
            var claveRfidReciente = $"rfid:";
            var claveDedup = $"camara:{placa}:{msg.PorticoId}";

            if (EsDuplicado(claveDedup)) return;

            // Verificar si hubo RFID reciente del mismo pórtico
            var claveRfidPorPortico = $"rfid-portico:{msg.PorticoId}";
            if (_ultimoProcesado.TryGetValue(claveRfidPorPortico, out var ultimoRfid) &&
                (DateTime.UtcNow - ultimoRfid) < VENTANA_PRIORIDAD)
            {
                _logger.LogInformation("[MQTT] Cámara ignorada: RFID ya procesó este pórtico hace <5s (Placa={Placa})", placa);
                return;
            }

            _logger.LogInformation("[MQTT] Cámara recibida: Placa={Placa} Portico={Portico}", placa, msg.PorticoId);

            using var scope = _scopeFactory.CreateScope();
            var service = scope.ServiceProvider.GetRequiredService<ITransitosService>();

            var dto = new TransitoRequestDto
            {
                TransitoId          = Guid.NewGuid().ToString(),
                PorticoId           = msg.PorticoId ?? "portico-norte-1",
                Timestamp           = DateTime.UtcNow,
                CategoriaVehicular  = msg.Categoria,
                Placa = new PlacaDto
                {
                    Texto     = placa,
                    Confianza = msg.Confianza,
                    ImagenUrl = msg.ImagenUrl
                }
            };

            var result = await service.ProcesarAsync(dto);
            await _hub.Clients.Group("operadores").SendAsync("NuevoTransito", result);
            _logger.LogInformation("[MQTT] Cámara procesada: Placa={Placa} Estado={Estado}", result.Placa, result.Estado);
        }

        private static readonly object _lockDedup = new object();
        private bool EsDuplicado(string clave)
        {
            lock (_lockDedup)
            {
                var ahora = DateTime.UtcNow;
                if (_ultimoProcesado.TryGetValue(clave, out var ultimo) && (ahora - ultimo) < VENTANA_PRIORIDAD)
                    return true;
                _ultimoProcesado[clave] = ahora;
                return false;
            }
        }

        private static readonly JsonSerializerOptions JsonOpts = new()
        {
            PropertyNameCaseInsensitive = true
        };

        /// <summary>
        /// Acepta PEM directo (empieza con "-----") o PEM codificado en Base64.
        /// Permite almacenar los certificados de AWS IoT Core como variables de entorno sin problemas de saltos de línea.
        /// </summary>
        private static string DecodePem(string value)
        {
            value = value.Trim();
            if (value.StartsWith("-----"))
                return value; // Ya es PEM puro

            // Es Base64 → decodificar
            var bytes = Convert.FromBase64String(value);
            return Encoding.UTF8.GetString(bytes);
        }

        private record RfidMqttMessage(string Epc, string? PorticoId);
        private record CamaraMqttMessage(string Placa, string? PorticoId, double Confianza, string? ImagenUrl, string? Categoria);
    }
}

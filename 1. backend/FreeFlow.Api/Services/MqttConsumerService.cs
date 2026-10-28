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
            // Sufijo único para evitar que AWS IoT Core kickee instancias paralelas de Render
            var baseId   = _config["Mqtt:ClientId"] ?? "freeflow-backend";
            var clientId = $"{baseId}-{Guid.NewGuid().ToString("N")[..6]}";
            var username = _config["Mqtt:Username"];
            var password = _config["Mqtt:Password"];
            var useTls   = bool.Parse(_config["Mqtt:UseTls"] ?? "false");
            var validarCertificado = !bool.TryParse(_config["Mqtt:ValidarCertificadoServidor"], out var validar) || validar;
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

                    // Resolver DNS explícitamente para evitar el error "Unspecified" de MQTTnet v4
                    var hostEntry = await System.Net.Dns.GetHostEntryAsync(host, stoppingToken);
                    var resolvedIp = hostEntry.AddressList.First(a => a.AddressFamily == System.Net.Sockets.AddressFamily.InterNetwork).ToString();
                    _logger.LogInformation("[MQTT] DNS resuelto: {Host} → {Ip}", host, resolvedIp);

                    var optionsBuilder = new MqttClientOptionsBuilder()
                        .WithClientId(clientId)
                        .WithTcpServer(resolvedIp, port)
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
                            o.WithSslProtocols(System.Security.Authentication.SslProtocols.Tls12);
                            // Validación normal del certificado del broker. Solo para depurar se puede
                            // desactivar con Mqtt:ValidarCertificadoServidor=false (inseguro).
                            if (!validarCertificado)
                                o.WithCertificateValidationHandler(_ => true);

                            if (!string.IsNullOrWhiteSpace(clientCertB64) && !string.IsNullOrWhiteSpace(privateKeyB64))
                            {
                                var certPem = DecodePem(clientCertB64);
                                var keyPem  = DecodePem(privateKeyB64);
                                var cert    = X509Certificate2.CreateFromPem(certPem, keyPem);
                                // Exportar a PKCS12 y recargar para que la clave privada quede enlazada
                                var certBytes = cert.Export(X509ContentType.Pkcs12);
                                var certFinal = X509CertificateLoader.LoadPkcs12(certBytes, null);
                                o.WithClientCertificates(new[] { certFinal });
                                _logger.LogInformation("[MQTT] Usando certificado X.509 (AWS IoT Core)");
                            }
                        });
                    }

                    var options = optionsBuilder.Build();

                    mqttClient.ApplicationMessageReceivedAsync += OnMessageReceived;

                    await mqttClient.ConnectAsync(options, stoppingToken);
                    _logger.LogInformation("[MQTT] ✓ Conectado al broker {Host}:{Port}", host, port);

                    await mqttClient.SubscribeAsync("freeflow/rfid",   MQTTnet.Protocol.MqttQualityOfServiceLevel.AtLeastOnce);
                    await mqttClient.SubscribeAsync("freeflow/camara", MQTTnet.Protocol.MqttQualityOfServiceLevel.AtLeastOnce);
                    _logger.LogInformation("[MQTT] ✓ Suscrito a freeflow/rfid y freeflow/camara");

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

            _logger.LogInformation("[MQTT] ← Mensaje recibido | Topic={Topic} | Payload={Payload}", topic, payload);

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

        // Los dos tópicos son solo transporte: la deduplicación por vehículo + pórtico (RN-02),
        // la idempotencia (RN-03) y la fusión cámara+RFID (RN-06) las hace TransitosService.
        private async Task ProcesarRfid(string payload)
        {
            var msg = JsonSerializer.Deserialize<RfidMqttMessage>(payload, JsonOpts);
            if (msg == null || string.IsNullOrWhiteSpace(msg.Epc)) return;

            using var scope = _scopeFactory.CreateScope();
            var service = scope.ServiceProvider.GetRequiredService<ITransitosService>();

            var dto = new TransitoRfidRequestDto
            {
                TransitoId = msg.TransitoId,
                RfidTag    = msg.Epc.Trim().ToUpperInvariant(),
                PorticoId  = PorticoOPorDefecto(msg.PorticoId),
                Timestamp  = LeerTimestamp(msg.Timestamp)
            };

            var result = await service.ProcesarRfidAsync(dto);
            await NotificarAsync(result);
            _logger.LogInformation("[MQTT] RFID procesado: Placa={Placa} Estado={Estado} Duplicado={Duplicado}",
                result.Placa, result.Estado, result.Duplicado);
        }

        private async Task ProcesarCamara(string payload)
        {
            var msg = JsonSerializer.Deserialize<CamaraMqttMessage>(payload, JsonOpts);
            if (msg == null || string.IsNullOrWhiteSpace(msg.Placa)) return;

            using var scope = _scopeFactory.CreateScope();
            var service = scope.ServiceProvider.GetRequiredService<ITransitosService>();

            var dto = new TransitoRequestDto
            {
                TransitoId         = msg.TransitoId ?? string.Empty,
                PorticoId          = PorticoOPorDefecto(msg.PorticoId),
                Timestamp          = LeerTimestamp(msg.Timestamp),
                CategoriaVehicular = msg.Categoria,
                Placa = new PlacaDto
                {
                    Texto     = msg.Placa,
                    Confianza = NormalizarConfianza(msg.Confianza),
                    ImagenUrl = msg.ImagenUrl
                }
            };

            var result = await service.ProcesarAsync(dto);
            await NotificarAsync(result);
            _logger.LogInformation("[MQTT] Cámara procesada: Placa={Placa} Estado={Estado} Duplicado={Duplicado}",
                result.Placa, result.Estado, result.Duplicado);
        }

        private Task NotificarAsync(TransitoResponseDto result) =>
            result.Duplicado
                ? Task.CompletedTask
                : _hub.Clients.Group(TransitosHub.GrupoOperadores).SendAsync(TransitosHub.EventoNuevoTransito, result);

        private string PorticoOPorDefecto(string? porticoId) =>
            string.IsNullOrWhiteSpace(porticoId) ? (_config["Mqtt:PorticoPorDefecto"] ?? "portico-norte-1") : porticoId;

        /// <summary>Hora de captura del edge (RN-05): ISO 8601 o segundos Unix. Si no llega, la de recepción.</summary>
        private static DateTime LeerTimestamp(JsonElement? valor)
        {
            if (valor is { ValueKind: JsonValueKind.Number } numero && numero.TryGetDouble(out var segundos))
                return DateTime.UnixEpoch.AddSeconds(segundos);
            if (valor is { ValueKind: JsonValueKind.String } texto && texto.TryGetDateTime(out var fecha))
                return fecha.ToUniversalTime();
            return DateTime.UtcNow;
        }

        /// <summary>Algunos scripts envían porcentaje (0–100); el contrato es 0–1.</summary>
        private static double NormalizarConfianza(double confianza) => confianza > 1 ? confianza / 100d : confianza;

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

        private record RfidMqttMessage(string Epc, string? PorticoId, string? TransitoId, JsonElement? Timestamp);
        private record CamaraMqttMessage(string Placa, string? PorticoId, double Confianza, string? ImagenUrl,
            string? Categoria, string? TransitoId, JsonElement? Timestamp);
    }
}

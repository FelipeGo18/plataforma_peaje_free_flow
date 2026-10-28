using System.Net.Sockets;
using System.Security.Cryptography.X509Certificates;
using System.Text;
using System.Text.Json;
using MQTTnet;
using MQTTnet.Client;

namespace FreeFlow.Api.Services
{
    public class RfidListenerService : BackgroundService
    {
        private readonly ILogger<RfidListenerService> _logger;
        private readonly IConfiguration _config;
        private readonly Dictionary<string, DateTime> _ultimoCobro = new();

        public RfidListenerService(ILogger<RfidListenerService> logger, IConfiguration config)
        {
            _logger = logger;
            _config = config;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            var ip         = _config["RfidAntena:Ip"]         ?? "192.168.1.26";
            var port       = int.Parse(_config["RfidAntena:Port"] ?? "49152");
            var porticoId  = _config["RfidAntena:PorticoId"]  ?? "portico-norte-1";
            var cooldown   = int.Parse(_config["RfidAntena:CooldownSegundos"] ?? "30");

            // Puente antena → MQTT para pruebas en el laboratorio. En la nube la antena (IP de LAN) no es
            // alcanzable, así que va apagado salvo que se active con RfidAntena:Enabled=true.
            if (!bool.TryParse(_config["RfidAntena:Enabled"], out var habilitado) || !habilitado)
            {
                _logger.LogInformation("[RFID] Listener deshabilitado (RfidAntena:Enabled=false).");
                return;
            }

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    _logger.LogInformation("[RFID] Conectando a {Ip}:{Port}...", ip, port);
                    using var tcp = new TcpClient();
                    await tcp.ConnectAsync(ip, port, stoppingToken);
                    _logger.LogInformation("[RFID] Conexión establecida.");

                    var stream = tcp.GetStream();
                    var buffer = new byte[1024];

                    while (!stoppingToken.IsCancellationRequested && tcp.Connected)
                    {
                        int bytesRead = await stream.ReadAsync(buffer, stoppingToken);
                        if (bytesRead == 0) break;

                        var raw = buffer[..bytesRead];
                        var epc = ExtraerEpc(raw);

                        if (epc == null)
                        {
                            _logger.LogDebug("[RFID] Frame corto ({N} bytes), ignorado.", bytesRead);
                            continue;
                        }

                        // Deduplicación por cooldown
                        var ahora = DateTime.UtcNow;
                        if (_ultimoCobro.TryGetValue(epc, out var ultimo) &&
                            (ahora - ultimo).TotalSeconds < cooldown)
                        {
                            _logger.LogDebug("[RFID] EPC {Epc} en cooldown, ignorado.", epc);
                            continue;
                        }
                        _ultimoCobro[epc] = ahora;

                        _logger.LogInformation("[RFID] EPC detectado: {Epc} → publicando a MQTT", epc);
                        await PublicarMqttAsync(epc, porticoId);
                    }
                }
                catch (OperationCanceledException)
                {
                    break;
                }
                catch (Exception ex)
                {
                    _logger.LogWarning("[RFID] Error de conexión: {Msg}. Reintentando en 5s...", ex.Message);
                    await Task.Delay(5000, stoppingToken);
                }
            }

            _logger.LogInformation("[RFID] Listener detenido.");
        }

        private async Task PublicarMqttAsync(string epc, string porticoId)
        {
            try
            {
                var host          = _config["Mqtt:Host"]          ?? "localhost";
                var port          = int.Parse(_config["Mqtt:Port"] ?? "1883");
                var username      = _config["Mqtt:Username"];
                var password      = _config["Mqtt:Password"];
                var useTls        = bool.Parse(_config["Mqtt:UseTls"] ?? "false");
                var clientCertB64 = _config["Mqtt:ClientCertPem"];
                var privateKeyB64 = _config["Mqtt:PrivateKeyPem"];

                var factory = new MqttFactory();
                using var mqttClient = factory.CreateMqttClient();

                var optionsBuilder = new MqttClientOptionsBuilder()
                    .WithClientId($"rfid-publisher-{Guid.NewGuid()}")
                    .WithTcpServer(host, port);

                if (!string.IsNullOrWhiteSpace(username) && !string.IsNullOrWhiteSpace(password))
                    optionsBuilder = optionsBuilder.WithCredentials(username, password);

                if (useTls)
                {
                    optionsBuilder = optionsBuilder.WithTlsOptions(o =>
                    {
                        o.UseTls();
                        if (bool.TryParse(_config["Mqtt:ValidarCertificadoServidor"], out var validar) && !validar)
                            o.WithCertificateValidationHandler(_ => true);

                        if (!string.IsNullOrWhiteSpace(clientCertB64) && !string.IsNullOrWhiteSpace(privateKeyB64))
                        {
                            var cert      = X509Certificate2.CreateFromPem(DecodePem(clientCertB64), DecodePem(privateKeyB64));
                            var certBytes = cert.Export(X509ContentType.Pkcs12);
                            var certFinal = X509CertificateLoader.LoadPkcs12(certBytes, null);
                            o.WithClientCertificates(new[] { certFinal });
                        }
                    });
                }

                await mqttClient.ConnectAsync(optionsBuilder.Build());

                var payload = JsonSerializer.Serialize(new { epc, porticoId });
                var message = new MqttApplicationMessageBuilder()
                    .WithTopic("freeflow/rfid")
                    .WithPayload(Encoding.UTF8.GetBytes(payload))
                    .WithQualityOfServiceLevel(MQTTnet.Protocol.MqttQualityOfServiceLevel.AtLeastOnce)
                    .Build();

                await mqttClient.PublishAsync(message);
                await mqttClient.DisconnectAsync();
                _logger.LogDebug("[RFID] Publicado a MQTT: {Payload}", payload);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "[RFID] Error publicando a MQTT para EPC {Epc}", epc);
            }
        }

        /// <summary>
        /// Frame Yazneo: CC FF FF 20 05 LEN 00 30 00 | EPC (12 bytes) | ...
        /// </summary>
        private static string? ExtraerEpc(byte[] raw)
        {
            if (raw.Length >= 21)
                return Convert.ToHexString(raw[9..21]);
            return null;
        }

        private static string DecodePem(string value)
        {
            value = value.Trim();
            if (value.StartsWith("-----")) return value;
            return Encoding.UTF8.GetString(Convert.FromBase64String(value));
        }
    }
}

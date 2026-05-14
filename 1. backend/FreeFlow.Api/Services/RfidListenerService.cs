using FreeFlow.Core.DTOs.Transitos;
using FreeFlow.Core.Interfaces;
using Microsoft.AspNetCore.SignalR;
using FreeFlow.Api.Hubs;
using System.Net.Sockets;

namespace FreeFlow.Api.Services
{
    public class RfidListenerService : BackgroundService
    {
        private readonly ILogger<RfidListenerService> _logger;
        private readonly IServiceScopeFactory _scopeFactory;
        private readonly IHubContext<TransitosHub> _hub;
        private readonly IConfiguration _config;

        private readonly Dictionary<string, DateTime> _ultimoCobro = new();

        public RfidListenerService(
            ILogger<RfidListenerService> logger,
            IServiceScopeFactory scopeFactory,
            IHubContext<TransitosHub> hub,
            IConfiguration config)
        {
            _logger   = logger;
            _scopeFactory = scopeFactory;
            _hub      = hub;
            _config   = config;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            var ip         = _config["RfidAntena:Ip"]         ?? "192.168.1.26";
            var port       = int.Parse(_config["RfidAntena:Port"] ?? "49152");
            var porticoId  = _config["RfidAntena:PorticoId"]  ?? "portico-norte-1";
            var cooldown   = int.Parse(_config["RfidAntena:CooldownSegundos"] ?? "30");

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

                        _logger.LogInformation("[RFID] EPC detectado: {Epc}", epc);
                        await ProcesarTagAsync(epc, porticoId, ahora);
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

        private async Task ProcesarTagAsync(string epc, string porticoId, DateTime timestamp)
        {
            try
            {
                using var scope = _scopeFactory.CreateScope();
                var service = scope.ServiceProvider.GetRequiredService<ITransitosService>();

                var dto = new TransitoRfidRequestDto
                {
                    RfidTag   = epc,
                    PorticoId = porticoId,
                    Timestamp = timestamp
                };

                var result = await service.ProcesarRfidAsync(dto);
                await _hub.Clients.Group("operadores").SendAsync("NuevoTransito", result);

                _logger.LogInformation("[RFID] Procesado: Placa={Placa} Estado={Estado} Monto={Monto}",
                    result.Placa, result.Estado, result.Monto);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "[RFID] Error procesando EPC {Epc}", epc);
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
    }
}

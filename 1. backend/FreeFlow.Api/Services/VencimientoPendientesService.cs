using FreeFlow.Core.Interfaces;

namespace FreeFlow.Api.Services
{
    /// <summary>
    /// Cada N minutos vence los tránsitos pendientes que pasaron el plazo de pago posterior:
    /// débito automático y, si falla, infracción (RN-18, RN-27).
    /// </summary>
    public class VencimientoPendientesService : BackgroundService
    {
        private readonly IServiceScopeFactory _scopeFactory;
        private readonly IConfiguration _config;
        private readonly ILogger<VencimientoPendientesService> _logger;

        public VencimientoPendientesService(
            IServiceScopeFactory scopeFactory,
            IConfiguration config,
            ILogger<VencimientoPendientesService> logger)
        {
            _scopeFactory = scopeFactory;
            _config = config;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            var minutos = int.TryParse(_config["Transitos:MinutosEntreVencimientos"], out var m) && m > 0 ? m : 15;
            using var timer = new PeriodicTimer(TimeSpan.FromMinutes(minutos));

            do
            {
                try
                {
                    using var scope = _scopeFactory.CreateScope();
                    var transitos = scope.ServiceProvider.GetRequiredService<ITransitosService>();
                    var procesados = await transitos.VencerPendientesAsync(stoppingToken);
                    if (procesados > 0)
                        _logger.LogInformation("Vencimiento de pendientes: {N} tránsitos procesados.", procesados);
                }
                catch (OperationCanceledException)
                {
                    break;
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Error venciendo tránsitos pendientes.");
                }
            }
            while (await timer.WaitForNextTickAsync(stoppingToken));
        }
    }
}

using System.Text.Json;
using FreeFlow.Core.DTOs.Cuenta;
using FreeFlow.Core.Interfaces;
using FreeFlow.Domain.Pagos;
using FreeFlow.Infrastructure.Models.Cuenta;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Supabase;

namespace FreeFlow.Infrastructure.Services
{
    public class CuentaService : ICuentaService
    {
        private readonly Client _supabase;
        private readonly IConfiguration _config;
        private readonly ILogger<CuentaService> _logger;

        public CuentaService(Client supabase, IConfiguration config, ILogger<CuentaService> logger)
        {
            _supabase = supabase;
            _config = config;
            _logger = logger;
        }

        private bool Simulacion => ModoSimulacion.EstaHabilitado(_config);
        private decimal SaldoInicial => Simulacion ? ModoSimulacion.SaldoBienvenida : 0m;

        public async Task<CuentaDto> GetSaldoAsync(string userId)
        {
            var cuenta = await GetCuentaAsync(userId) ?? await CrearCuentaModelAsync(userId);
            return MapToDto(cuenta);
        }

        /// <summary>
        /// Recarga de saldo. Hoy solo existe la recarga simulada (sin cobro real), disponible
        /// únicamente en modo simulación (RN-17). La recarga pagada con pasarela está pendiente.
        /// </summary>
        public async Task<CuentaDto> RecargarAsync(string userId, decimal monto)
        {
            if (!Simulacion)
                throw new UnauthorizedAccessException("La recarga sin pago solo está disponible en modo simulación.");
            if (monto <= 0 || !Dinero.EsMontoValido(monto))
                throw new ArgumentException("El monto debe ser un valor en pesos mayor a cero y sin centavos.");

            var cuenta = await GetCuentaAsync(userId) ?? await CrearCuentaModelAsync(userId);

            cuenta.Saldo += monto;
            cuenta.ActualizadoEn = DateTime.UtcNow;

            var updated = await _supabase.From<CuentaModel>().Update(cuenta);

            await RegistrarMovimientoAsync(userId, "recarga", monto, $"Recarga simulada de ${monto:N0} COP");

            return MapToDto(updated.Models.FirstOrDefault() ?? cuenta);
        }

        public async Task<List<MovimientoDto>> GetMovimientosAsync(string userId)
        {
            var response = await _supabase
                .From<MovimientoModel>()
                .Where(m => m.UserId == userId)
                .Order("fecha", Supabase.Postgrest.Constants.Ordering.Descending)
                .Limit(50)
                .Get();

            return response.Models.Select(m => new MovimientoDto
            {
                Id = m.Id,
                Tipo = m.Tipo,
                Monto = m.Monto,
                Concepto = m.Concepto,
                Fecha = m.Fecha
            }).ToList();
        }

        public async Task<CuentaDto> CrearCuentaInicialAsync(string userId)
        {
            var existente = await GetCuentaAsync(userId);
            if (existente != null) return MapToDto(existente);

            var cuenta = await CrearCuentaModelAsync(userId);
            return MapToDto(cuenta);
        }

        public async Task<bool> DebitarSaldoTransitoAsync(string userId, decimal monto, string referencia, string concepto)
        {
            try
            {
                var response = await _supabase.Rpc("debitar_saldo_transito", new Dictionary<string, object>
                {
                    { "p_user_id", userId },
                    { "p_monto", monto },
                    { "p_referencia", referencia },
                    { "p_concepto", concepto }
                });

                var contenido = response.Content?.Trim();
                return contenido != null && JsonSerializer.Deserialize<bool>(contenido);
            }
            catch (Exception ex)
            {
                // Si la función SQL no existe (migración sin aplicar) se sigue con la tarjeta.
                _logger.LogError(ex, "No se pudo debitar saldo para {UserId} ({Referencia})", userId, referencia);
                return false;
            }
        }

        public async Task RegistrarMovimientoAsync(string userId, string tipo, decimal monto, string concepto)
        {
            var mov = new MovimientoModel
            {
                Id = Guid.NewGuid().ToString(),
                UserId = userId,
                Tipo = tipo,
                Monto = monto,
                Concepto = concepto,
                Fecha = DateTime.UtcNow
            };
            await _supabase.From<MovimientoModel>().Insert(mov);
        }

        private async Task<CuentaModel?> GetCuentaAsync(string userId)
        {
            var response = await _supabase.From<CuentaModel>().Where(c => c.UserId == userId).Get();
            return response.Models.FirstOrDefault();
        }

        private async Task<CuentaModel> CrearCuentaModelAsync(string userId)
        {
            var saldoInicial = SaldoInicial;
            var nueva = new CuentaModel
            {
                Id = Guid.NewGuid().ToString(),
                UserId = userId,
                Saldo = saldoInicial,
                ActualizadoEn = DateTime.UtcNow
            };
            var response = await _supabase.From<CuentaModel>().Insert(nueva);

            if (saldoInicial > 0)
                await RegistrarMovimientoAsync(userId, "recarga", saldoInicial, "Saldo inicial de bienvenida (simulación)");

            return response.Models.FirstOrDefault() ?? nueva;
        }

        private static CuentaDto MapToDto(CuentaModel c) => new()
        {
            UserId = c.UserId,
            Saldo = c.Saldo,
            ActualizadoEn = c.ActualizadoEn
        };
    }
}

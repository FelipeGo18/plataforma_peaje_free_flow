using FreeFlow.Core.DTOs.Cuenta;
using FreeFlow.Core.Interfaces;
using FreeFlow.Infrastructure.Models.Cuenta;
using Supabase;

namespace FreeFlow.Infrastructure.Services
{
    public class CuentaService : ICuentaService
    {
        private readonly Client _supabase;
        private const decimal SALDO_INICIAL = 50000m;

        public CuentaService(Client supabase)
        {
            _supabase = supabase;
        }

        public async Task<CuentaDto> GetSaldoAsync(string userId)
        {
            var response = await _supabase
                .From<CuentaModel>()
                .Where(c => c.UserId == userId)
                .Get();

            var cuenta = response.Models.FirstOrDefault();
            if (cuenta == null)
                cuenta = await CrearCuentaModelAsync(userId);

            return MapToDto(cuenta);
        }

        public async Task<CuentaDto> RecargarAsync(string userId, decimal monto)
        {
            if (monto <= 0)
                throw new ArgumentException("El monto debe ser mayor a cero.");

            var response = await _supabase
                .From<CuentaModel>()
                .Where(c => c.UserId == userId)
                .Get();

            var cuenta = response.Models.FirstOrDefault();
            if (cuenta == null)
                cuenta = await CrearCuentaModelAsync(userId);

            cuenta.Saldo += monto;
            cuenta.ActualizadoEn = DateTime.UtcNow;

            var updated = await _supabase.From<CuentaModel>().Update(cuenta);

            await RegistrarMovimientoAsync(userId, "recarga", monto, $"Recarga de saldo por ${monto:N0} COP");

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
            var existing = await _supabase
                .From<CuentaModel>()
                .Where(c => c.UserId == userId)
                .Get();

            if (existing.Models.Any())
                return MapToDto(existing.Models.First());

            var cuenta = await CrearCuentaModelAsync(userId);
            await RegistrarMovimientoAsync(userId, "recarga", SALDO_INICIAL, "Saldo inicial de bienvenida");
            return MapToDto(cuenta);
        }

        private async Task<CuentaModel> CrearCuentaModelAsync(string userId)
        {
            var nueva = new CuentaModel
            {
                Id = Guid.NewGuid().ToString(),
                UserId = userId,
                Saldo = SALDO_INICIAL,
                ActualizadoEn = DateTime.UtcNow
            };
            var response = await _supabase.From<CuentaModel>().Insert(nueva);
            return response.Models.FirstOrDefault() ?? nueva;
        }

        public async Task DebitarAsync(string userId, decimal monto)
        {
            var response = await _supabase.From<CuentaModel>()
                .Where(c => c.UserId == userId).Get();
            var cuenta = response.Models.FirstOrDefault()
                ?? throw new InvalidOperationException("Cuenta no encontrada.");
            cuenta.Saldo -= monto;
            cuenta.ActualizadoEn = DateTime.UtcNow;
            await _supabase.From<CuentaModel>().Update(cuenta);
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

        private static CuentaDto MapToDto(CuentaModel c) => new()
        {
            UserId = c.UserId,
            Saldo = c.Saldo,
            ActualizadoEn = c.ActualizadoEn
        };
    }
}

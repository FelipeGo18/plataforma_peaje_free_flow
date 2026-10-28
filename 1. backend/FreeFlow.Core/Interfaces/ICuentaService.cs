using FreeFlow.Core.DTOs.Cuenta;

namespace FreeFlow.Core.Interfaces
{
    public interface ICuentaService
    {
        Task<CuentaDto> GetSaldoAsync(string userId);
        Task<CuentaDto> RecargarAsync(string userId, decimal monto);
        Task<List<MovimientoDto>> GetMovimientosAsync(string userId);
        Task<CuentaDto> CrearCuentaInicialAsync(string userId);
        Task RegistrarMovimientoAsync(string userId, string tipo, decimal monto, string concepto);

        /// <summary>
        /// Descuenta del saldo de forma atómica e idempotente por <paramref name="referencia"/> (RN-17).
        /// False si no hay cuenta o el saldo no alcanza; el saldo nunca queda negativo.
        /// </summary>
        Task<bool> DebitarSaldoTransitoAsync(string userId, decimal monto, string referencia, string concepto);
    }
}

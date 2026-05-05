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
        Task DebitarAsync(string userId, decimal monto);
    }
}

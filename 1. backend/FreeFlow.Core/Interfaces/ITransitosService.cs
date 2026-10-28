using FreeFlow.Core.DTOs.Transitos;

namespace FreeFlow.Core.Interfaces
{
    public interface ITransitosService
    {
        Task<TransitoResponseDto> ProcesarAsync(TransitoRequestDto dto);
        Task<TransitoResponseDto> ProcesarRfidAsync(TransitoRfidRequestDto dto);
        Task<List<TransitoResponseDto>> GetAllAsync(string? estado = null, string? placa = null, int page = 1, int pageSize = 50);
        Task<TransitoResponseDto?> GetByIdAsync(string id);
        Task<List<TransitoResponseDto>> GetByUserAsync(string userId, int page = 1, int pageSize = 50);
        Task<bool> PagarPendienteAsync(string userId, string transitoId);

        /// <summary>
        /// Procesa los pendientes cuyo plazo de pago posterior venció (RN-18): intenta un débito
        /// automático y, si falla o no hay cuenta, los convierte en infracción. Devuelve cuántos procesó.
        /// </summary>
        Task<int> VencerPendientesAsync(CancellationToken cancellationToken = default);
    }
}

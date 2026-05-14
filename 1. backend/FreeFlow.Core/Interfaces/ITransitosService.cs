using FreeFlow.Core.DTOs.Transitos;

namespace FreeFlow.Core.Interfaces
{
    public interface ITransitosService
    {
        Task<TransitoResponseDto> ProcesarAsync(TransitoRequestDto dto);
        Task<List<TransitoResponseDto>> GetAllAsync(string? estado = null, string? placa = null, int page = 1, int pageSize = 50);
        Task<TransitoResponseDto?> GetByIdAsync(string id);
        Task<List<TransitoResponseDto>> GetByUserAsync(string userId, int page = 1, int pageSize = 50);
        Task<TransitoResponseDto> ProcesarRfidAsync(TransitoRfidRequestDto dto);
        Task<bool> PagarPendienteAsync(string userId, string transitoId);
    }
}

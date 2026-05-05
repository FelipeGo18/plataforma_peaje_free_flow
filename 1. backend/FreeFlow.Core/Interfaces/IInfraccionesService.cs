using FreeFlow.Core.DTOs.Infracciones;

namespace FreeFlow.Core.Interfaces
{
    public interface IInfraccionesService
    {
        Task<List<InfraccionDto>> GetAllAsync(string? estado = null);
        Task<InfraccionDto?> GetByIdAsync(string id);
        Task<InfraccionDto> UpdateEstadoAsync(string id, string nuevoEstado);
    }
}

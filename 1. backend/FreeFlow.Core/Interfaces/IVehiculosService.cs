using FreeFlow.Core.DTOs.Vehiculos;

namespace FreeFlow.Core.Interfaces
{
    public interface IVehiculosService
    {
        Task<List<VehiculoDto>> GetByUserAsync(string userId);
        Task<VehiculoDto> CreateAsync(string userId, CreateVehiculoDto dto);
        Task<VehiculoDto> UpdateAsync(string userId, string vehiculoId, CreateVehiculoDto dto);
        Task DeleteAsync(string userId, string vehiculoId);
    }
}

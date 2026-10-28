using FreeFlow.Core.DTOs.Vehiculos;

namespace FreeFlow.Core.Interfaces
{
    public interface IVehiculosService
    {
        Task<List<VehiculoDto>> GetByUserAsync(string userId);
        Task<VehiculoDto> CreateAsync(string userId, CreateVehiculoDto dto);
        Task<VehiculoDto> UpdateAsync(string userId, string vehiculoId, CreateVehiculoDto dto);
        Task DeleteAsync(string userId, string vehiculoId);

        /// <summary>Vehículos activos con categoría exenta pendiente de verificar (RN-10).</summary>
        Task<List<VehiculoDto>> GetPorVerificarAsync();

        /// <summary>El staff confirma (o corrige) la categoría de un vehículo.</summary>
        Task<VehiculoDto> VerificarCategoriaAsync(string vehiculoId, string categoriaConfirmada);
    }
}

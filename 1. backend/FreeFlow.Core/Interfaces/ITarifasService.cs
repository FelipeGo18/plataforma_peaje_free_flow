using FreeFlow.Core.DTOs.Tarifas;

namespace FreeFlow.Core.Interfaces
{
    public interface ITarifasService
    {
        Task<List<TarifaDto>> GetVigentesAsync();
        Task<TarifaDto> CreateAsync(CreateTarifaDto dto);
        Task<TarifaDto> UpdateAsync(string id, CreateTarifaDto dto);
        Task<decimal> GetValorAsync(string categoria);
    }
}

using FreeFlow.Core.DTOs.Tarifas;

namespace FreeFlow.Core.Interfaces
{
    public interface ITarifasService
    {
        Task<List<TarifaDto>> GetVigentesAsync();
        Task<TarifaDto> CreateAsync(CreateTarifaDto dto);
        Task<TarifaDto> UpdateAsync(string id, CreateTarifaDto dto);

        /// <summary>
        /// Tarifa vigente en la fecha del tránsito para la categoría y el pórtico (RN-11).
        /// Null si no hay ninguna tarifa vigente.
        /// </summary>
        Task<decimal?> GetValorAsync(string categoria, string? porticoId, DateTime fechaTransito);
    }
}

using FreeFlow.Core.DTOs.Infracciones;
using FreeFlow.Core.Interfaces;
using FreeFlow.Infrastructure.Models.Infracciones;
using Supabase;

namespace FreeFlow.Infrastructure.Services
{
    public class InfraccionesService : IInfraccionesService
    {
        private readonly Client _supabase;

        public InfraccionesService(Client supabase)
        {
            _supabase = supabase;
        }

        public async Task<List<InfraccionDto>> GetAllAsync(string? estado = null)
        {
            var response = await _supabase.From<InfraccionModel>()
                .Order("creado_en", Supabase.Postgrest.Constants.Ordering.Descending)
                .Get();

            var items = response.Models.AsEnumerable();
            if (!string.IsNullOrWhiteSpace(estado))
                items = items.Where(i => i.Estado == estado);

            return items.Select(MapToDto).ToList();
        }

        public async Task<InfraccionDto?> GetByIdAsync(string id)
        {
            var response = await _supabase.From<InfraccionModel>()
                .Where(i => i.Id == id).Get();
            var item = response.Models.FirstOrDefault();
            return item == null ? null : MapToDto(item);
        }

        public async Task<InfraccionDto> UpdateEstadoAsync(string id, string nuevoEstado)
        {
            var response = await _supabase.From<InfraccionModel>()
                .Where(i => i.Id == id).Get();
            var infraccion = response.Models.FirstOrDefault()
                ?? throw new KeyNotFoundException("Infracción no encontrada.");

            infraccion.Estado = nuevoEstado;
            var updated = await _supabase.From<InfraccionModel>().Update(infraccion);
            return MapToDto(updated.Models.FirstOrDefault() ?? infraccion);
        }

        private static InfraccionDto MapToDto(InfraccionModel i) => new()
        {
            Id = i.Id,
            TransitoId = i.TransitoId,
            Placa = i.Placa,
            ImagenUrl = i.ImagenUrl,
            Estado = i.Estado,
            CreadoEn = i.CreadoEn
        };
    }
}

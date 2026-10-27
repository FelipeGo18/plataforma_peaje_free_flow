using FreeFlow.Core.DTOs.Infracciones;
using FreeFlow.Core.Interfaces;
using FreeFlow.Domain.Infracciones;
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
            var query = _supabase.From<InfraccionModel>();
            var response = string.IsNullOrWhiteSpace(estado)
                ? await query.Order("creado_en", Supabase.Postgrest.Constants.Ordering.Descending).Get()
                : await query.Where(i => i.Estado == estado)
                    .Order("creado_en", Supabase.Postgrest.Constants.Ordering.Descending).Get();

            return response.Models.Select(MapToDto).ToList();
        }

        public async Task<InfraccionDto?> GetByIdAsync(string id)
        {
            var response = await _supabase.From<InfraccionModel>()
                .Where(i => i.Id == id).Get();
            var item = response.Models.FirstOrDefault();
            return item == null ? null : MapToDto(item);
        }

        /// <summary>Solo se permiten las transiciones de la máquina de estados (RN-28).</summary>
        public async Task<InfraccionDto> UpdateEstadoAsync(string id, string nuevoEstado)
        {
            if (!EstadosInfraccion.EsValido(nuevoEstado))
                throw new ArgumentException($"Estado de infracción desconocido: '{nuevoEstado}'.");

            var response = await _supabase.From<InfraccionModel>()
                .Where(i => i.Id == id).Get();
            var infraccion = response.Models.FirstOrDefault()
                ?? throw new KeyNotFoundException("Infracción no encontrada.");

            var destino = nuevoEstado.Trim().ToLowerInvariant();
            if (!EstadosInfraccion.PuedeTransicionar(infraccion.Estado, destino))
                throw new InvalidOperationException(
                    $"No se puede pasar de '{infraccion.Estado}' a '{destino}'. Permitidos: {string.Join(", ", EstadosInfraccion.Siguientes(infraccion.Estado))}.");

            infraccion.Estado = destino;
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

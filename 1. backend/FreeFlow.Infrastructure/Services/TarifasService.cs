using FreeFlow.Core.DTOs.Tarifas;
using FreeFlow.Core.Interfaces;
using FreeFlow.Infrastructure.Models.Tarifas;
using Supabase;

namespace FreeFlow.Infrastructure.Services
{
    public class TarifasService : ITarifasService
    {
        private readonly Client _supabase;

        private static readonly Dictionary<string, decimal> TARIFAS_DEFAULT = new()
        {
            { "I",   5700m  },
            { "II",  8600m  },
            { "III", 11400m },
            { "IV",  11400m },
            { "V",   17100m },
            { "VI",  17100m },
            { "VII", 22800m },
        };

        public TarifasService(Client supabase)
        {
            _supabase = supabase;
        }

        public async Task<List<TarifaDto>> GetVigentesAsync()
        {
            var now = DateTime.UtcNow;
            var response = await _supabase.From<TarifaModel>().Get();

            var vigentes = response.Models
                .Where(t => t.VigenciaDesde <= now && (t.VigenciaHasta == null || t.VigenciaHasta >= now))
                .OrderBy(t => t.Categoria)
                .ToList();

            return vigentes.Select(MapToDto).ToList();
        }

        public async Task<TarifaDto> CreateAsync(CreateTarifaDto dto)
        {
            var model = new TarifaModel
            {
                Id = Guid.NewGuid().ToString(),
                Categoria = dto.Categoria,
                Valor = dto.Valor,
                PorticoId = dto.PorticoId,
                VigenciaDesde = dto.VigenciaDesde,
                VigenciaHasta = dto.VigenciaHasta
            };
            var response = await _supabase.From<TarifaModel>().Insert(model);
            return MapToDto(response.Models.FirstOrDefault() ?? model);
        }

        public async Task<TarifaDto> UpdateAsync(string id, CreateTarifaDto dto)
        {
            var response = await _supabase.From<TarifaModel>().Where(t => t.Id == id).Get();
            var tarifa = response.Models.FirstOrDefault()
                ?? throw new KeyNotFoundException("Tarifa no encontrada.");

            tarifa.Valor = dto.Valor;
            tarifa.VigenciaDesde = dto.VigenciaDesde;
            tarifa.VigenciaHasta = dto.VigenciaHasta;

            var updated = await _supabase.From<TarifaModel>().Update(tarifa);
            return MapToDto(updated.Models.FirstOrDefault() ?? tarifa);
        }

        public async Task<decimal> GetValorAsync(string categoria)
        {
            var vigentes = await GetVigentesAsync();
            var tarifa = vigentes.FirstOrDefault(t => t.Categoria == categoria);
            if (tarifa != null) return tarifa.Valor;

            return TARIFAS_DEFAULT.TryGetValue(categoria, out var val) ? val : 5700m;
        }

        private static TarifaDto MapToDto(TarifaModel t) => new()
        {
            Id = t.Id,
            Categoria = t.Categoria,
            Valor = t.Valor,
            PorticoId = t.PorticoId,
            VigenciaDesde = t.VigenciaDesde,
            VigenciaHasta = t.VigenciaHasta
        };
    }
}

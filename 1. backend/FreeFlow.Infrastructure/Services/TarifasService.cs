using FreeFlow.Core.DTOs.Tarifas;
using FreeFlow.Core.Interfaces;
using FreeFlow.Domain.Pagos;
using FreeFlow.Domain.Tarifas;
using FreeFlow.Infrastructure.Models.Tarifas;
using Supabase;

namespace FreeFlow.Infrastructure.Services
{
    public class TarifasService : ITarifasService
    {
        private readonly Client _supabase;

        public TarifasService(Client supabase)
        {
            _supabase = supabase;
        }

        public async Task<List<TarifaDto>> GetVigentesAsync()
        {
            var now = DateTime.UtcNow;
            var response = await _supabase.From<TarifaModel>().Get();

            var vigentes = response.Models
                .Where(t => Categorias.EsValida(t.Categoria))
                .Where(t => t.VigenciaDesde <= now && (t.VigenciaHasta == null || t.VigenciaHasta >= now))
                .OrderBy(t => t.Categoria)
                .ToList();

            return vigentes.Select(MapToDto).ToList();
        }

        public async Task<TarifaDto> CreateAsync(CreateTarifaDto dto)
        {
            var categoria = ValidarYNormalizar(dto);

            var model = new TarifaModel
            {
                Id = Guid.NewGuid().ToString(),
                Categoria = categoria,
                Valor = dto.Valor,
                PorticoId = string.IsNullOrWhiteSpace(dto.PorticoId) ? null : dto.PorticoId.Trim(),
                VigenciaDesde = dto.VigenciaDesde,
                VigenciaHasta = dto.VigenciaHasta
            };
            var response = await _supabase.From<TarifaModel>().Insert(model);
            return MapToDto(response.Models.FirstOrDefault() ?? model);
        }

        public async Task<TarifaDto> UpdateAsync(string id, CreateTarifaDto dto)
        {
            ValidarYNormalizar(dto);

            var response = await _supabase.From<TarifaModel>().Where(t => t.Id == id).Get();
            var tarifa = response.Models.FirstOrDefault()
                ?? throw new KeyNotFoundException("Tarifa no encontrada.");

            tarifa.Valor = dto.Valor;
            tarifa.VigenciaDesde = dto.VigenciaDesde;
            tarifa.VigenciaHasta = dto.VigenciaHasta;

            var updated = await _supabase.From<TarifaModel>().Update(tarifa);
            return MapToDto(updated.Models.FirstOrDefault() ?? tarifa);
        }

        public async Task<decimal?> GetValorAsync(string categoria, string? porticoId, DateTime fechaTransito)
        {
            // Exentas por ley: no dependen de la tabla (RN-12).
            if (Categorias.EsExenta(categoria)) return 0m;

            var response = await _supabase.From<TarifaModel>()
                .Where(t => t.Categoria == categoria)
                .Get();

            var tarifas = response.Models.Select(t =>
                new TarifaVigencia(t.Categoria, t.Valor, t.PorticoId, t.VigenciaDesde, t.VigenciaHasta));

            return ResolvedorTarifa.Resolver(tarifas, categoria, porticoId, fechaTransito);
        }

        private static string ValidarYNormalizar(CreateTarifaDto dto)
        {
            var categoria = Categorias.Normalizar(dto.Categoria);
            if (categoria == null || !Categorias.EsValida(categoria))
                throw new ArgumentException($"La categoría '{dto.Categoria}' no existe en el catálogo.");
            if (Categorias.EsExenta(categoria))
                throw new ArgumentException($"La categoría {categoria} es exenta: no lleva tarifa.");
            if (!Dinero.EsMontoValido(dto.Valor) || dto.Valor == 0)
                throw new ArgumentException("El valor debe ser un monto en pesos mayor que cero y sin centavos.");
            if (dto.VigenciaHasta != null && dto.VigenciaHasta < dto.VigenciaDesde)
                throw new ArgumentException("La vigencia final no puede ser anterior a la inicial.");

            return categoria;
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

using Supabase.Postgrest.Attributes;
using Supabase.Postgrest.Models;

namespace FreeFlow.Infrastructure.Models.Tarifas
{
    [Table("tarifas")]
    public class TarifaModel : BaseModel
    {
        [PrimaryKey("id", false)]
        public string Id { get; set; } = string.Empty;

        [Column("categoria")]
        public string Categoria { get; set; } = string.Empty;

        [Column("valor")]
        public decimal Valor { get; set; }

        [Column("portico_id")]
        public string? PorticoId { get; set; }

        [Column("vigencia_desde")]
        public DateTime VigenciaDesde { get; set; }

        [Column("vigencia_hasta")]
        public DateTime? VigenciaHasta { get; set; }
    }
}

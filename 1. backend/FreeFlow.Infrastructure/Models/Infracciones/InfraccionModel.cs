using Supabase.Postgrest.Attributes;
using Supabase.Postgrest.Models;

namespace FreeFlow.Infrastructure.Models.Infracciones
{
    [Table("infracciones")]
    public class InfraccionModel : BaseModel
    {
        [PrimaryKey("id", false)]
        public string Id { get; set; } = string.Empty;

        [Column("transito_id")]
        public string TransitoId { get; set; } = string.Empty;

        [Column("placa")]
        public string Placa { get; set; } = string.Empty;

        [Column("imagen_url")]
        public string? ImagenUrl { get; set; }

        [Column("estado")]
        public string Estado { get; set; } = "pendiente";

        [Column("creado_en")]
        public DateTime CreadoEn { get; set; }
    }
}

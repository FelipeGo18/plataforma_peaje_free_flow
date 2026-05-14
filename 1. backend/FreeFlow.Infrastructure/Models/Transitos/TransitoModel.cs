using Supabase.Postgrest.Attributes;
using Supabase.Postgrest.Models;

namespace FreeFlow.Infrastructure.Models.Transitos
{
    [Table("transitos")]
    public class TransitoModel : BaseModel
    {
        [PrimaryKey("id", false)]
        public string Id { get; set; } = string.Empty;

        [Column("transito_id")]
        public string TransitoId { get; set; } = string.Empty;

        [Column("portico_id")]
        public string PorticoId { get; set; } = string.Empty;

        [Column("placa")]
        public string Placa { get; set; } = string.Empty;

        [Column("user_id")]
        public string? UserId { get; set; }

        [Column("categoria")]
        public string Categoria { get; set; } = string.Empty;

        [Column("monto")]
        public decimal Monto { get; set; }

        [Column("estado")]
        public string Estado { get; set; } = string.Empty;

        [Column("imagen_url")]
        public string? ImagenUrl { get; set; }

        [Column("timestamp")]
        public DateTime Timestamp { get; set; }

        [Column("origen_deteccion")]
        public string OrigenDeteccion { get; set; } = "camara";
    }
}

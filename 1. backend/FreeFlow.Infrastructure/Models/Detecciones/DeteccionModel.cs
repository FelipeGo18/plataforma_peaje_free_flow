using Supabase.Postgrest.Attributes;
using Supabase.Postgrest.Models;

namespace FreeFlow.Infrastructure.Models.Detecciones
{
    [Table("detecciones")]
    public class DeteccionModel : BaseModel
    {
        [Column("camara_id")]
        public string CamaraId { get; set; } = string.Empty;

        [Column("placa")]
        public string Placa { get; set; } = string.Empty;

        [Column("confianza")]
        public decimal? Confianza { get; set; }

        [Column("frame_ts")]
        public DateTime FrameTs { get; set; }

        [Column("imagen_url")]
        public string? ImagenUrl { get; set; }
    }
}

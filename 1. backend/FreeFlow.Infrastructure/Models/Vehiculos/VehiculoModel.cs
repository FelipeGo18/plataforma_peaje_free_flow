using Supabase.Postgrest.Attributes;
using Supabase.Postgrest.Models;

namespace FreeFlow.Infrastructure.Models.Vehiculos
{
    [Table("vehiculos")]
    public class VehiculoModel : BaseModel
    {
        [PrimaryKey("id", false)]
        public string Id { get; set; } = string.Empty;

        [Column("user_id")]
        public string UserId { get; set; } = string.Empty;

        [Column("placa")]
        public string Placa { get; set; } = string.Empty;

        [Column("marca")]
        public string Marca { get; set; } = string.Empty;

        [Column("modelo")]
        public string Modelo { get; set; } = string.Empty;

        [Column("anio")]
        public int Anio { get; set; }

        [Column("categoria")]
        public string Categoria { get; set; } = "I";

        /// <summary>False mientras el staff no confirme una categoría exenta (RN-10).</summary>
        [Column("categoria_verificada")]
        public bool CategoriaVerificada { get; set; } = true;

        [Column("rfid_tag")]
        public string? RfidTag { get; set; }

        [Column("activo")]
        public bool Activo { get; set; } = true;

        [Column("creado_en")]
        public DateTime CreadoEn { get; set; }
    }
}

using Supabase.Postgrest.Attributes;
using Supabase.Postgrest.Models;

namespace FreeFlow.Infrastructure.Models.Staff
{
    [Table("usuarios")]
    public class UsuarioModel : BaseModel
    {
        [PrimaryKey("id", false)]
        public Guid Id { get; set; }

        [Column("rol_id")]
        public Guid? RolId { get; set; }

        [Column("nombre")]
        public string? Nombre { get; set; }

        [Column("apellido")]
        public string? Apellido { get; set; }

        [Column("email")]
        public string Email { get; set; } = string.Empty;

        [Column("estado")]
        public string Estado { get; set; } = "activo";

        [Column("created_at")]
        public DateTime FechaCreacion { get; set; }
    }
}
using Supabase.Postgrest.Attributes;
using Supabase.Postgrest.Models;

namespace FreeFlow.Infrastructure.Models.Staff
{
    [Table("roles")]
    public class RolModel : BaseModel
    {
        [PrimaryKey("id", false)]
        public Guid Id { get; set; }

        [Column("nombre")]
        public string Nombre { get; set; } = string.Empty;

        [Column("descripcion")]
        public string? Descripcion { get; set; }

        [Column("created_at")]
        public DateTime FechaCreacion { get; set; }
    }
}
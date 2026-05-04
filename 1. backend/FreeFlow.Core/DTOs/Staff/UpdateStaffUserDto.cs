namespace FreeFlow.Core.DTOs.Staff
{
    public class UpdateStaffDto
    {
        public string? Nombre { get; set; }
        public string? Apellido { get; set; }
        public Guid? RolId { get; set; }
        public string? Estado { get; set; }
    }
}

namespace FreeFlow.Api.DTOs.Staff;
{
    public class CreateStaffUserDto
    {
        public string Nombre { get; set; } = string.Empty;
        public string Apellido { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
        public Guid RolId { get; set; }
    }  
}
 

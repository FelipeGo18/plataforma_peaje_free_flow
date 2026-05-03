namespace FreeFlow.Core.DTOs.Auth
{
    public class ProfileResponseDto
    {
        public string UserId { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Nombre { get; set; } = string.Empty;
        public string Apellido { get; set; } = string.Empty;
        public string? Rol { get; set; }
    }
}

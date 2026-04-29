public class StaffUserDto
{
    public string Id { get; set; } = string.Empty;
    public string Nombre { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Rol { get; set; } = "cliente"; 
    public string Estado { get; set; } = "activo"; 
    public DateTime FechaCreacion { get; set; }
}
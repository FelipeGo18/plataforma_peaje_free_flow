namespace FreeFlow.Core.DTOs.Auth
{
    /// <summary>
    /// Autorregistro de clientes. No lleva rol: todo registro crea un CLIENTE (RN-31).
    /// Los roles de staff los asigna un administrador desde /api/staff/usuarios.
    /// </summary>
    public class RegisterRequestDto
    {
        public string Email { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
    }
}

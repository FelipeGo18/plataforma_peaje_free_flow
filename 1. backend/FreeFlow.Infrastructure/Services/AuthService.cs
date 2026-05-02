using FreeFlow.core.DTOs.Auth;
using FreeFlow.Core.Interfaces;

namespace FreeFlow.Infraestructure.Services
{
    public class AuthService : IAuthService
    {
        private readonly Supabase.Client _supabaseClient;

        public AuthService(Supabase.Client supabaseClient)
        {
            _supabaseClient = supabaseClient;
        }

        public async Task<AuthResponseDto> LoginAsync(LoginRequestDto request)
        {
            var session = await _supabaseClient.Auth.SingIn(request.Email, request.Password);

            if(session == null || session.User == null)
                throw new UnauthorizedAccessException("Credenciales incorrectas");

            return new AuthResponseDto
            {
                Token  = session.AccessToken ?? "",
                UserId = session.User.Id ?? "",
                Email  = session.User.Email ?? ""
            };
        }

        public async Task<AuthResponseDto> RegisterAsync(RegisterRequestDto request)
        {
            var options = new Supabase.Gotrue.SingOptions
            {
                Data = new Dictionary<string, object>
                {
                    { "rol", request.Rol }
                }
            };

            var session = await _supabaseClient.Auth.SingIn(request.Email, request.Password, options);

            if(session == null || session.User == null)
                throw new Exeption("Error al crear usuario");
            
            return new AuthResponseDto
            {
                Token  = session.AccessToken ?? "",
                UserId = session.User.Id ?? "",
                Email  = session.User.Email ?? "",
                Rol    = request.Rol,
                Messa  = "Usuario creado con exito"
            };
        }
        
    }
}
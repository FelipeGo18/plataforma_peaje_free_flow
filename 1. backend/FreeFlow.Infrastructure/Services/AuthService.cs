using FreeFlow.Core.DTOs.Auth;
using FreeFlow.Core.Interfaces;
using Supabase.Gotrue;
using System.Threading.Tasks;

namespace FreeFlow.Infrastructure.Services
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
            var session = await _supabaseClient.Auth.SignIn(request.Email, request.Password);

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
            var session = await _supabaseClient.Auth.SignUp(request.Email, request.Password);

            if(session == null || session.User == null)
                throw new Exception("Error al crear usuario");
            
            return new AuthResponseDto
            {
                Token  = session.AccessToken ?? "",
                UserId = session.User.Id ?? "",
                Email  = session.User.Email ?? "",
                Rol    = request.Rol,
                Message = "Usuario creado con exito"
            };
        }

        public async Task<AuthResponseDto> OAuthLoginAsync(string provider, string? redirectTo = null)
        {
            var providerEnum = provider.ToLower() switch
            {
                "google" => Supabase.Gotrue.Constants.Provider.Google,
                "github" => Supabase.Gotrue.Constants.Provider.Github,
                "azure" => Supabase.Gotrue.Constants.Provider.Azure,
                _ => throw new ArgumentException($"Proveedor {provider} no soportado")
            };

            var authState = await _supabaseClient.Auth.SignIn(providerEnum);

            var url = authState?.Uri?.ToString() ?? "";

            if(string.IsNullOrEmpty(url))
                throw new Exception("Error al iniciar sesión con OAuth");

            return new AuthResponseDto
            {
                Token = "",
                UserId = "",
                Email = "",
                Message = url
            };
        }

        public async Task<AuthResponseDto> OAuthCallbackAsync(string accessToken, string? refreshToken = null)
        {
            var session = await _supabaseClient.Auth.RetrieveSessionAsync();
            
            if(session == null || session.User == null)
                throw new UnauthorizedAccessException("Token inválido");

            return new AuthResponseDto
            {
                Token = session.AccessToken ?? "",
                UserId = session.User.Id ?? "",
                Email = session.User.Email ?? "",
                Message = "Autenticación OAuth exitosa"
            };
        }
        
    }
}

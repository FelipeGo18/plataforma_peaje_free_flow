using FreeFlow.Core.DTOs.Auth;
using FreeFlow.Core.Interfaces;
using FreeFlow.Infrastructure.Models.Staff;
using Supabase.Gotrue;
using System;
using System.Linq;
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

            // Obtener el rol del usuario desde la tabla usuarios → roles
            var usuarioResponse = await _supabaseClient
                .From<UsuarioModel>()
                .Filter("id", Supabase.Postgrest.Constants.Operator.Equals, session.User.Id!)
                .Get();

            var usuario = usuarioResponse.Models.FirstOrDefault();
            string? rolNombre = null;

            if (usuario?.RolId != null)
            {
                var rolResponse = await _supabaseClient
                    .From<RolModel>()
                    .Filter("id", Supabase.Postgrest.Constants.Operator.Equals, usuario.RolId.ToString()!)
                    .Get();
                rolNombre = rolResponse.Models.FirstOrDefault()?.Nombre;
            }

            return new AuthResponseDto
            {
                Token  = session.AccessToken ?? "",
                UserId = session.User.Id ?? "",
                Email  = session.User.Email ?? "",
                Rol    = rolNombre
            };
        }


        public async Task<AuthResponseDto> RegisterAsync(RegisterRequestDto request)
        {
            try
            {
               
                var session = await _supabaseClient.Auth.SignUp(request.Email, request.Password);

                if(session == null || session.User == null)
                    throw new Exception("Error al crear usuario");

                // La inserción en 'usuarios' se realiza automáticamente
                // mediante el trigger 'on_auth_user_created' en la base de datos
                
                return new AuthResponseDto
                {
                    Token  = session.AccessToken ?? "",
                    UserId = session.User.Id ?? "",
                    Email  = session.User.Email ?? "",
                    Rol    = request.Rol,
                    Message = "Usuario creado con exito"
                };
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error en RegisterAsync: {ex.Message}");
                Console.WriteLine($"StackTrace: {ex.StackTrace}");

                if (ex.Message.Contains("user_already_exists") || ex.Message.Contains("User already registered"))
                {
                    throw new ArgumentException("El correo electrónico ya se encuentra registrado.");
                }

                throw;
            }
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

        public async Task<ProfileResponseDto> GetProfileAsync(string userId)
        {
            var user = await _supabaseClient.Auth.GetUser(userId);

            if(user == null)
                throw new Exception("Usuario no encontrado");

            string? nombre = null;
            string? apellido = null;

            if (user.UserMetadata != null)
            {
                user.UserMetadata.TryGetValue("nombre", out var n);
                user.UserMetadata.TryGetValue("apellido", out var a);
                nombre = n?.ToString();
                apellido = a?.ToString();
            }

            return new ProfileResponseDto
            {
                UserId = user.Id ?? "",
                Email = user.Email ?? "",
                Nombre = nombre ?? "",
                Apellido = apellido ?? "",
                Rol = null
            };
        }

        public async Task<ProfileResponseDto> UpdateProfileAsync(string userId, ProfileRequestDto request)
        {
            var attributes = new Supabase.Gotrue.UserAttributes
            {
                Data = new Dictionary<string, object>
                {
                    { "nombre", request.Nombre },
                    { "apellido", request.Apellido }
                }
            };

            var user = await _supabaseClient.Auth.Update(attributes);

            if(user == null)
                throw new Exception("Error al actualizar perfil");

            return new ProfileResponseDto
            {
                UserId = user.Id ?? "",
                Email = user.Email ?? "",
                Nombre = request.Nombre,
                Apellido = request.Apellido
            };
        }
        
    }
}

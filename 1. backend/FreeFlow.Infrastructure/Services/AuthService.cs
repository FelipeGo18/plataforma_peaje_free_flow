using FreeFlow.Core.DTOs.Auth;
using FreeFlow.Core.Interfaces;
using FreeFlow.Domain.Seguridad;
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

            if (session == null || session.User == null)
                throw new UnauthorizedAccessException("Credenciales incorrectas");

            var usuarioResponse = await _supabaseClient
                .From<UsuarioModel>()
                .Filter("id", Supabase.Postgrest.Constants.Operator.Equals, session.User.Id!)
                .Get();

            var usuario = usuarioResponse.Models.FirstOrDefault();

            // Verificar si el usuario está bloqueado
            if (usuario?.Estado?.ToLower() == "bloqueado")
                throw new UnauthorizedAccessException("user_blocked");

            // Si no encontramos el registro del usuario (podría ser bloqueado y oculto por RLS),
            // verificamos directamente con Supabase Auth si el usuario tiene acceso
            // En cualquier caso, si no hay registro en la tabla de usuarios, denegamos
            if (usuario == null)
            {
                Console.WriteLine($"[AuthService] LoginAsync: usuario {session.User.Id} no encontrado en tabla usuarios — acceso denegado");
                throw new UnauthorizedAccessException("user_blocked");
            }

            string? rolNombre = null;

            if (usuario.RolId != null)
            {
                var rolResponse = await _supabaseClient
                    .From<RolModel>()
                    .Filter("id", Supabase.Postgrest.Constants.Operator.Equals, usuario.RolId.ToString()!)
                    .Get();
                
                rolNombre = rolResponse.Models.FirstOrDefault()?.Nombre;
            }

            return new AuthResponseDto
            {
                Token = session.AccessToken ?? "",
                UserId = session.User.Id ?? "",
                Email = session.User.Email ?? "",
                Rol = rolNombre
            };
        }


        public async Task<AuthResponseDto> RegisterAsync(RegisterRequestDto request)
        {
            try
            {
                var session = await _supabaseClient.Auth.SignUp(request.Email, request.Password);

                if (session == null || session.User == null)
                    throw new Exception("Error al crear usuario");

                // Verificar que tenemos User.Id
                if (string.IsNullOrEmpty(session.User.Id))
                {
                    // Intentar obtener el usuario recién creado
                    var userResponse = await _supabaseClient.Auth.GetUser(session.AccessToken ?? "");
                    if (userResponse?.Id != null)
                    {
                        session.User.Id = userResponse.Id;
                    }
                    else
                    {
                        throw new Exception("No se pudo obtener el ID del usuario creado");
                    }
                }

                var userId = Guid.Parse(session.User.Id);

                // El autorregistro siempre crea un cliente (RN-31): el rol nunca viene de la petición.
                var rolNombre = Roles.PorDefecto;

                var rolResponse = await _supabaseClient
                    .From<RolModel>()
                    .Where(r => r.Nombre == rolNombre)
                    .Get();

                var rolId = rolResponse.Models.FirstOrDefault()?.Id;
                Console.WriteLine($"Rol encontrado: {rolId?.ToString() ?? "NO ENCONTRADO"}");

                // Verificar si el usuario ya existe en la tabla
                var existingUser = await _supabaseClient
                    .From<UsuarioModel>()
                    .Where(u => u.Id == userId)
                    .Get();

                Console.WriteLine($"Usuario existente en tabla: {existingUser.Models.Count}");

                if (existingUser.Models.Count == 0)
                {
                    // Insertar en tabla usuarios solo si no existe
                    var usuario = new UsuarioModel
                    {
                        Id = userId,
                        Email = session.User.Email ?? "",
                        RolId = rolId,
                        Estado = "activo"
                    };
                    Console.WriteLine($"Insertando usuario: Id={usuario.Id}, Email={usuario.Email}, RolId={usuario.RolId}");
                    
                    try
                    {
                        var insertResponse = await _supabaseClient.From<UsuarioModel>().Insert(usuario);
                        Console.WriteLine($"Usuario insertado exitosamente. Models count: {insertResponse.Models.Count}");
                    }
                    catch (Exception insertEx)
                    {
                        Console.WriteLine($"ERROR al insertar usuario: {insertEx.Message}");
                    }
                }
                else
                {
                    // Usuario ya existente (por ejemplo, staff creado por un admin): se conserva su rol.
                    var usuario = existingUser.Models.First();
                    usuario.Email = session.User.Email ?? usuario.Email;
                    usuario.RolId ??= rolId;
                    usuario.Estado = "activo";
                    Console.WriteLine($"Actualizando usuario existente: Id={usuario.Id}, Email={usuario.Email}, RolId={usuario.RolId}");

                    try
                    {
                        var updateResponse = await _supabaseClient.From<UsuarioModel>().Update(usuario);
                        Console.WriteLine($"Usuario actualizado exitosamente. Models count: {updateResponse.Models.Count}");
                    }
                    catch (Exception updateEx)
                    {
                        Console.WriteLine($"ERROR al actualizar usuario: {updateEx.Message}");
                    }
                }

                return new AuthResponseDto
                {
                    Token = session.AccessToken ?? "",
                    UserId = session.User.Id ?? "",
                    Email = session.User.Email ?? "",
                    Rol = rolNombre.ToLowerInvariant(),
                    Message = "Usuario creado con exito"
                };
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error en RegisterAsync: {ex.Message}");

                if (ex.Message.Contains("user_already_exists") || ex.Message.Contains("User already registered"))
                    throw new ArgumentException("El correo electrónico ya se encuentra registrado.");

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

            if (string.IsNullOrEmpty(url))
                throw new Exception("Error al iniciar sesión con OAuth");

            if (!string.IsNullOrWhiteSpace(redirectTo))
            {
                var separator = url.Contains('?') ? "&" : "?";
                url = $"{url}{separator}redirect_to={Uri.EscapeDataString(redirectTo)}";
            }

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
            if (string.IsNullOrWhiteSpace(accessToken))
                throw new UnauthorizedAccessException("Token inválido");

            var user = await _supabaseClient.Auth.GetUser(accessToken);

            if (user == null || string.IsNullOrWhiteSpace(user.Id))
                throw new UnauthorizedAccessException("Token inválido");

            var userId = Guid.Parse(user.Id);
            var rolResponse = await _supabaseClient
                .From<RolModel>()
                .Filter("nombre", Supabase.Postgrest.Constants.Operator.Equals, "CLIENTE")
                .Get();

            var rolId = rolResponse.Models.FirstOrDefault()?.Id;
            var usuarioResponse = await _supabaseClient
                .From<UsuarioModel>()
                .Filter("id", Supabase.Postgrest.Constants.Operator.Equals, userId.ToString())
                .Get();

            if (usuarioResponse.Models.Count == 0)
            {
                var usuario = new UsuarioModel
                {
                    Id = userId,
                    Email = user.Email ?? "",
                    RolId = rolId,
                    Estado = "activo"
                };
                await _supabaseClient.From<UsuarioModel>().Insert(usuario);
            }
            else
            {
                var usuario = usuarioResponse.Models.First();
                Console.WriteLine($"[AuthService] OAuthCallback: usuario encontrado id={userId}, estado={usuario.Estado}");

                // Verificar si el usuario está bloqueado antes de permitir el login OAuth
                if (usuario.Estado?.ToLower() == "bloqueado")
                {
                    Console.WriteLine($"[AuthService] OAuthCallback: BLOQUEADO — denegando acceso a {user.Email}");
                    throw new UnauthorizedAccessException("user_blocked");
                }

                // Solo actualizar si el email cambió — evitar disparar triggers innecesarios
                var emailActual = user.Email ?? "";
                if (!string.Equals(usuario.Email, emailActual, StringComparison.OrdinalIgnoreCase))
                {
                    Console.WriteLine($"[AuthService] OAuthCallback: actualizando email {usuario.Email} -> {emailActual}");
                    usuario.Email = emailActual;
                    await _supabaseClient.From<UsuarioModel>().Update(usuario);
                }
            }

            // Buscar el rol real para devolverlo
            var finalUsuarioResponse = await _supabaseClient
                .From<UsuarioModel>()
                .Filter("id", Supabase.Postgrest.Constants.Operator.Equals, userId.ToString())
                .Get();
            var finalUsuario = finalUsuarioResponse.Models.FirstOrDefault();
            
            string? rolNombre = null;
            if (finalUsuario?.RolId != null)
            {
                var finalRolResponse = await _supabaseClient
                    .From<RolModel>()
                    .Filter("id", Supabase.Postgrest.Constants.Operator.Equals, finalUsuario.RolId.ToString()!)
                    .Get();
                rolNombre = finalRolResponse.Models.FirstOrDefault()?.Nombre;
            }

            return new AuthResponseDto
            {
                Token = accessToken,
                UserId = user.Id ?? "",
                Email = user.Email ?? "",
                Rol = rolNombre,
                Message = "Autenticación OAuth exitosa"
            };
        }

        public async Task<ProfileResponseDto> GetProfileAsync(string token)
        {
            var user = await _supabaseClient.Auth.GetUser(token);

            if (user == null)
                throw new UnauthorizedAccessException("Token inválido");

            // Buscar en tabla usuarios para obtener nombre, apellido y rol
            var usuarioResponse = await _supabaseClient
                .From<UsuarioModel>()
                .Filter("id", Supabase.Postgrest.Constants.Operator.Equals, user.Id)
                .Get();

            var usuario = usuarioResponse.Models.FirstOrDefault();

            // Buscar el nombre del rol
            string? rolNombre = null;
            if (usuario?.RolId != null)
            {
                var rolResponse = await _supabaseClient
                    .From<RolModel>()
                    .Filter("id", Supabase.Postgrest.Constants.Operator.Equals, usuario.RolId.ToString()!)
                    .Get();
                rolNombre = rolResponse.Models.FirstOrDefault()?.Nombre;
            }

            return new ProfileResponseDto
            {
                UserId = user.Id ?? "",
                Email = user.Email ?? "",
                Nombre = usuario?.Nombre ?? "",
                Apellido = usuario?.Apellido ?? "",
                Rol = rolNombre
            };
        }

        public async Task<ProfileResponseDto> UpdateProfileAsync(string token, ProfileRequestDto request)
        {
            var user = await _supabaseClient.Auth.GetUser(token);

            if (user == null)
                throw new UnauthorizedAccessException("Token inválido");

            var userId = Guid.Parse(user.Id!);

            // Buscar usuario en tabla usuarios
            var usuarioResponse = await _supabaseClient
                .From<UsuarioModel>()
                .Filter("id", Supabase.Postgrest.Constants.Operator.Equals, userId.ToString())
                .Get();

            var usuario = usuarioResponse.Models.FirstOrDefault();

            if (usuario == null)
            {
                // Si no existe, crearlo
                usuario = new UsuarioModel
                {
                    Id = userId,
                    Email = user.Email ?? "",
                    Nombre = request.Nombre,
                    Apellido = request.Apellido,
                    Estado = "activo"
                };
                await _supabaseClient.From<UsuarioModel>().Insert(usuario);
            }
            else
            {
                // Actualizar nombre y apellido
                usuario.Nombre = request.Nombre;
                usuario.Apellido = request.Apellido;
                await _supabaseClient.From<UsuarioModel>().Update(usuario);
            }

            // Buscar el nombre del rol para la respuesta
            string? rolNombre = null;
            if (usuario?.RolId != null)
            {
                var rolResponse = await _supabaseClient
                    .From<RolModel>()
                    .Filter("id", Supabase.Postgrest.Constants.Operator.Equals, usuario.RolId.ToString()!)
                    .Get();
                rolNombre = rolResponse.Models.FirstOrDefault()?.Nombre;
            }

            return new ProfileResponseDto
            {
                UserId = user.Id ?? "",
                Email = user.Email ?? "",
                Nombre = request.Nombre,
                Apellido = request.Apellido,
                Rol = rolNombre
            };
        }
    }
}

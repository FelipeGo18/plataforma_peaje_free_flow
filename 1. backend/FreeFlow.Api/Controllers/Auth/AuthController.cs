using Microsoft.AspNetCore.Mvc;
using System.Collections.Generic;
using FreeFlow.Api.DTOs.Auth;

namespace FreeFlow.Api.Controllers.Auth
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly Supabase.Client _supabaseClient;

        //contrsuctor
        public AuthController(Supabase.Client supabaseClient)
        {
            _supabaseClient = supabaseClient;
        }

        // Endpoint
        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginRequestDto request)
        {
            try
            {
                // Conectar con supabase
                var session = await _supabaseClient.Auth.SignIn(request.Email, request.Password);

                if (session == null || session.User == null)
                {
                    return Unauthorized(new
                    {
                        message = "Credenciales Incorrectas",
                        session ,
                        user = session?.User
                    });
                }

                return Ok(new
                {
                    token = session.AccessToken,
                    user = new
                    {
                        id = session.User.Id,
                        email = session.User.Email
                    }
                });
            }
            catch (Exception ex)
            {
                // Supabase lanza excepción para credenciales inválidas — mapear a 401
                var msg = ex.Message?.ToLowerInvariant() ?? "";
                if (msg.Contains("invalid") || msg.Contains("credentials") || msg.Contains("login"))
                    return Unauthorized(new { error_code = "invalid_credentials" });

                if (msg.Contains("email") && msg.Contains("confirm"))
                    return BadRequest(new { error_code = "email_not_confirmed" });

                if (msg.Contains("rate") || msg.Contains("limit"))
                    return BadRequest(new { error_code = "over_request_rate_limit" });

                // Error genuino del servidor
                return StatusCode(500, new { message = "Error interno. Intenta más tarde." });
            }
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterRequestDto request)
        {
            try
            {
                var options = new Supabase.Gotrue.SignUpOptions
                {
                    Data = new Dictionary<string, object>
                    {
                        { "rol", request.Rol }
                    }
                };
                var session = await _supabaseClient.Auth.SignUp(request.Email, request.Password, options);

                if (session == null || session.User == null)
                {
                    return BadRequest(new
                    {
                        message = "Error al crear Usuario",
                        session
                    });
                }
                return Ok(new
                {
                    message = "Usuario creado exitosamente",
                    token = session.AccessToken,
                    user = new
                    {
                        id = session.User.Id,
                        email = session.User.Email,
                        rol = request.Rol
                    }
                });
            }
            catch (Exception ex)
            {
                var msg = ex.Message?.ToLowerInvariant() ?? "";
                if (msg.Contains("already") || msg.Contains("exists") || msg.Contains("taken"))
                    return BadRequest(new { error_code = "user_already_exists" });

                if (msg.Contains("weak") || msg.Contains("password"))
                    return BadRequest(new { error_code = "weak_password" });

                if (msg.Contains("rate") || msg.Contains("limit"))
                    return BadRequest(new { error_code = "over_request_rate_limit" });

                return StatusCode(500, new { message = "Error interno. Intenta más tarde." });
            }

        }
    }
}

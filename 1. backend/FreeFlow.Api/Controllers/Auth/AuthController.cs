using Microsoft.AspNetCore.Mvc;
using System.Collections.Generic;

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
        public async Task<IActionResult> Login([FromBody] LoginRequest request)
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
                return StatusCode(500, new
                {
                    message = "Error al autenticar: " + ex.Message,
                    stackTrace = ex.StackTrace
                });
            }
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterRequest request)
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
                return StatusCode(500, new
                {
                    message = "Error al registrar: " + ex.Message,
                    stackTrace = ex.StackTrace
                });
            }

        }


        public class LoginRequest
        {
            public string Email { get; set; } = string.Empty;
            public string Password { get; set; } = string.Empty;
        }

        public class RegisterRequest
        {
            public string Email { get; set; } = string.Empty;
            public string Password { get; set; } = string.Empty;
            public string Rol { get; set; } = "cliente";
        }
    }
}

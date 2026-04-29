using Microsoft.AspNetCore.Mvc;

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
                    return Unauthorized(new
                    {
                        message = "Credenciales Incorrectas",
                        session = session,
                        user = session?.User
                    });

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
            catch(Exception ex)
            {
                return StatusCode(500, new
                {
                    message = "Error al autenticar: " + ex.Message,
                    stackTrace = ex.StackTrace
                });
            }
        }
    }

    // Recibe el Json del frontend
    public class LoginRequest
    {
        public string Email { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
    }
}

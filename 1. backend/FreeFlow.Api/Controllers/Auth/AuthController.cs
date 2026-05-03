using Microsoft.AspNetCore.Mvc;
using FreeFlow.Core.DTOs.Auth;
using FreeFlow.Core.Interfaces;

namespace FreeFlow.Api.Controllers.Auth
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly IAuthService _authService;

        public AuthController(IAuthService authService)
        {
            _authService = authService;
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginRequestDto request)
        {
            try
            {
                var result = await _authService.LoginAsync(request);
                return Ok(result);
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error al autenticar: " + ex.Message });
            }
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterRequestDto request)
        {
            try
            {
                var result = await _authService.RegisterAsync(request);
                return Ok(result);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error al registrar: " + ex.Message });
            }
        }

        [HttpPost("oauth/login")]
        public async Task<IActionResult> OAuthLogin([FromBody] OAuthRequestDto request)
        {
            try
            {
                var result = await _authService.OAuthLoginAsync(request.Provider, request.RedirectTo);
                return Ok(result);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error al iniciar OAuth: " + ex.Message });
            }
        }

        [HttpPost("oauth/callback")]
        public async Task<IActionResult> OAuthCallback([FromBody] OAuthCallbackDto request)
        {
            try
            {
                var result = await _authService.OAuthCallbackAsync(request.AccessToken, request.RefreshToken);
                return Ok(result);
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error en callback OAuth: " + ex.Message });
            }
        }

        [HttpGet("perfil")]
        public async Task<IActionResult> GetProfile()
        {
            try
            {
                var token = Request.Headers["Authorization"].ToString().Replace("Bearer ", "").Trim();
                if (string.IsNullOrEmpty(token))
                    return Unauthorized(new { message = "Token no proporcionado" });

                var result = await _authService.GetProfileAsync(token);
                return Ok(result);
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error al obtener perfil: " + ex.Message });
            }
        }

        [HttpPut("perfil")]
        public async Task<IActionResult> UpdateProfile([FromBody] ProfileRequestDto request)
        {
            try
            {
                var token = Request.Headers["Authorization"].ToString().Replace("Bearer ", "").Trim();
                if (string.IsNullOrEmpty(token))
                    return Unauthorized(new { message = "Token no proporcionado" });

                var result = await _authService.UpdateProfileAsync(token, request);
                return Ok(result);
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error al actualizar perfil: " + ex.Message });
            }
        }
    }
}
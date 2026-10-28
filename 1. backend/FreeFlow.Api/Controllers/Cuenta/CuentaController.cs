using FreeFlow.Core.DTOs.Cuenta;
using FreeFlow.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace FreeFlow.Api.Controllers.Cuenta
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class CuentaController : ControllerBase
    {
        private readonly ICuentaService _cuentaService;

        public CuentaController(ICuentaService cuentaService)
        {
            _cuentaService = cuentaService;
        }

        private string GetUserId() =>
            User.FindFirstValue("sub") ?? User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? throw new UnauthorizedAccessException("No se pudo obtener el usuario.");

        [HttpGet("saldo")]
        public async Task<IActionResult> GetSaldo()
        {
            var userId = GetUserId();
            var cuenta = await _cuentaService.GetSaldoAsync(userId);
            return Ok(cuenta);
        }

        [HttpPost("recargar")]
        public async Task<IActionResult> Recargar([FromBody] RecargaDto dto)
        {
            try
            {
                var userId = GetUserId();
                var cuenta = await _cuentaService.RecargarAsync(userId, dto.Monto);
                return Ok(cuenta);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (UnauthorizedAccessException ex)
            {
                return StatusCode(StatusCodes.Status403Forbidden, new { message = ex.Message });
            }
        }

        [HttpGet("movimientos")]
        public async Task<IActionResult> GetMovimientos()
        {
            var userId = GetUserId();
            var movimientos = await _cuentaService.GetMovimientosAsync(userId);
            return Ok(movimientos);
        }
    }
}

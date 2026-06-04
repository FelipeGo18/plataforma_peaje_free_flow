using FreeFlow.Api.Hubs;
using FreeFlow.Core.DTOs.Transitos;
using FreeFlow.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using System.Security.Claims;

namespace FreeFlow.Api.Controllers.Transitos
{
    [ApiController]
    [Route("api/[controller]")]
    public class TransitosController : ControllerBase
    {
        private readonly ITransitosService _transitosService;
        private readonly IHubContext<TransitosHub> _hubContext;

        public TransitosController(ITransitosService transitosService, IHubContext<TransitosHub> hubContext)
        {
            _transitosService = transitosService;
            _hubContext = hubContext;
        }

        private string? GetUserId() =>
            User.FindFirstValue("sub") ?? User.FindFirstValue(ClaimTypes.NameIdentifier);

        /// <summary>Confirmación de endpoint requerida por AWS IoT Core antes de enviar mensajes.</summary>
        [HttpGet]
        [AllowAnonymous]
        public IActionResult ConfirmarAwsIot([FromQuery] string? confirmationToken)
        {
            // AWS IoT Core hace GET con confirmationToken para verificar propiedad del endpoint
            return Ok(new { confirmationToken });
        }

        /// <summary>Endpoint llamado por el lector RFID al detectar un tag.</summary>
        [HttpPost("rfid")]
        [AllowAnonymous]
        public async Task<IActionResult> ProcesarRfid([FromBody] TransitoRfidRequestDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.RfidTag))
                return BadRequest(new { message = "RfidTag es requerido." });
            if (dto.Timestamp == default)
                dto.Timestamp = DateTime.UtcNow;

            var result = await _transitosService.ProcesarRfidAsync(dto);
            await _hubContext.Clients.Group("operadores").SendAsync("NuevoTransito", result);
            return Ok(result);
        }

        /// <summary>Endpoint llamado por el Jetson al detectar un vehículo.</summary>
        [HttpPost]
        [AllowAnonymous]
        public async Task<IActionResult> Procesar([FromBody] TransitoRequestDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Placa?.Texto))
                return BadRequest(new { message = "Placa es requerida." });
            if (string.IsNullOrWhiteSpace(dto.TransitoId))
                dto.TransitoId = Guid.NewGuid().ToString();
            if (dto.Timestamp == default)
                dto.Timestamp = DateTime.UtcNow;

            var result = await _transitosService.ProcesarAsync(dto);
            await _hubContext.Clients.Group("operadores").SendAsync("NuevoTransito", result);
            return Ok(result);
        }

        [HttpGet]
        [Authorize]
        public async Task<IActionResult> GetAll(
            [FromQuery] string? estado,
            [FromQuery] string? placa,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 50)
        {
            var transitos = await _transitosService.GetAllAsync(estado, placa, page, pageSize);
            return Ok(transitos);
        }

        /// <summary>Historial de tránsitos del usuario autenticado.</summary>
        [HttpGet("mis-transitos")]
        [Authorize]
        public async Task<IActionResult> GetMios([FromQuery] int page = 1, [FromQuery] int pageSize = 50)
        {
            var userId = GetUserId();
            if (string.IsNullOrEmpty(userId)) return Unauthorized();
            var transitos = await _transitosService.GetByUserAsync(userId, page, pageSize);
            return Ok(transitos);
        }

        [HttpGet("{id}")]
        [Authorize]
        public async Task<IActionResult> GetById(string id)
        {
            var transito = await _transitosService.GetByIdAsync(id);
            return transito == null ? NotFound() : Ok(transito);
        }
    }
}

using FreeFlow.Api.Hubs;
using FreeFlow.Api.Seguridad;
using FreeFlow.Core.DTOs.Transitos;
using FreeFlow.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;

namespace FreeFlow.Api.Controllers.Transitos
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class TransitosController : ControllerBase
    {
        private readonly ITransitosService _transitosService;
        private readonly IHubContext<TransitosHub> _hubContext;

        public TransitosController(ITransitosService transitosService, IHubContext<TransitosHub> hubContext)
        {
            _transitosService = transitosService;
            _hubContext = hubContext;
        }

        /// <summary>Confirmación de endpoint requerida por AWS IoT Core antes de enviar mensajes.</summary>
        [HttpGet("confirmar")]
        [AllowAnonymous]
        public IActionResult ConfirmarAwsIot([FromQuery] string? confirmationToken)
        {
            return Ok(new { confirmationToken });
        }

        /// <summary>Lectura de TAG RFID desde el pórtico. Exige X-Portico-Key salvo en modo simulación.</summary>
        [HttpPost("rfid")]
        [AllowAnonymous]
        [ServiceFilter(typeof(PorticoAutorizadoFilter))]
        public async Task<IActionResult> ProcesarRfid([FromBody] TransitoRfidRequestDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.RfidTag))
                return BadRequest(new { message = "RfidTag es requerido." });
            if (string.IsNullOrWhiteSpace(dto.PorticoId))
                return BadRequest(new { message = "PorticoId es requerido." });

            var result = await _transitosService.ProcesarRfidAsync(dto);
            await NotificarAsync(result);
            return Ok(result);
        }

        /// <summary>Lectura de placa desde el pórtico (Jetson). Exige X-Portico-Key salvo en modo simulación.</summary>
        [HttpPost]
        [AllowAnonymous]
        [ServiceFilter(typeof(PorticoAutorizadoFilter))]
        public async Task<IActionResult> Procesar([FromBody] TransitoRequestDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Placa?.Texto))
                return BadRequest(new { message = "Placa es requerida." });
            if (string.IsNullOrWhiteSpace(dto.PorticoId))
                return BadRequest(new { message = "PorticoId es requerido." });

            try
            {
                var result = await _transitosService.ProcesarAsync(dto);
                await NotificarAsync(result);
                return Ok(result);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        /// <summary>Todos los tránsitos: solo staff (RN-35).</summary>
        [HttpGet]
        [Authorize(Policy = Politicas.Staff)]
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
        public async Task<IActionResult> GetMios([FromQuery] int page = 1, [FromQuery] int pageSize = 50)
        {
            var userId = Politicas.UserId(User);
            if (string.IsNullOrEmpty(userId)) return Unauthorized();
            var transitos = await _transitosService.GetByUserAsync(userId, page, pageSize);
            return Ok(transitos);
        }

        /// <summary>Detalle de un tránsito: solo staff. El cliente usa mis-transitos.</summary>
        [HttpGet("{id}")]
        [Authorize(Policy = Politicas.Staff)]
        public async Task<IActionResult> GetById(string id)
        {
            var transito = await _transitosService.GetByIdAsync(id);
            return transito == null ? NotFound() : Ok(transito);
        }

        private Task NotificarAsync(TransitoResponseDto result) =>
            result.Duplicado
                ? Task.CompletedTask
                : _hubContext.Clients.Group(TransitosHub.GrupoOperadores).SendAsync(TransitosHub.EventoNuevoTransito, result);
    }
}

using FreeFlow.Core.Interfaces;
using FreeFlow.Api.Seguridad;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FreeFlow.Api.Controllers.Infracciones
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Policy = Politicas.Staff)]
    public class InfraccionesController : ControllerBase
    {
        private readonly IInfraccionesService _infraccionesService;

        public InfraccionesController(IInfraccionesService infraccionesService)
        {
            _infraccionesService = infraccionesService;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] string? estado)
        {
            var infracciones = await _infraccionesService.GetAllAsync(estado);
            return Ok(infracciones);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(string id)
        {
            var infraccion = await _infraccionesService.GetByIdAsync(id);
            return infraccion == null ? NotFound() : Ok(infraccion);
        }

        /// <summary>Cambio de estado según la máquina de estados (RN-28). Autoridad solo lee (RN-29).</summary>
        [HttpPatch("{id}/estado")]
        [Authorize(Policy = Politicas.GestionOperativa)]
        public async Task<IActionResult> UpdateEstado(string id, [FromBody] UpdateEstadoRequest req)
        {
            try
            {
                var result = await _infraccionesService.UpdateEstadoAsync(id, req.Estado);
                return Ok(result);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new { message = ex.Message });
            }
        }
    }

    public record UpdateEstadoRequest(string Estado);
}

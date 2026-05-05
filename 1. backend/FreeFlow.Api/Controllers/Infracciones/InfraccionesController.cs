using FreeFlow.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FreeFlow.Api.Controllers.Infracciones
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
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

        [HttpPatch("{id}/estado")]
        public async Task<IActionResult> UpdateEstado(string id, [FromBody] UpdateEstadoRequest req)
        {
            try
            {
                var result = await _infraccionesService.UpdateEstadoAsync(id, req.Estado);
                return Ok(result);
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
        }
    }

    public record UpdateEstadoRequest(string Estado);
}

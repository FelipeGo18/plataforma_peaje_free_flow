using Microsoft.AspNetCore.Mvc;
using FreeFlow.Core.DTOs.Detecciones;
using FreeFlow.Core.Interfaces;

namespace FreeFlow.Api.Controllers.Detecciones
{
    [ApiController]
    [Route("api/[controller]")]
    public class DeteccionesController : ControllerBase
    {
        private readonly IDeteccionesService _deteccionesService;

        public DeteccionesController(IDeteccionesService deteccionesService)
        {
            _deteccionesService = deteccionesService;
        }

        /// <summary>
        /// Recibe una detección de placa desde la Jetson y la guarda en Supabase.
        /// La tabla tiene Realtime activado, así el frontend la recibe al instante.
        /// </summary>
        [HttpPost]
        public async Task<IActionResult> RegistrarDeteccion([FromBody] DeteccionRequestDto dto)
        {
            try
            {
                var result = await _deteccionesService.RegistrarDeteccionAsync(dto);
                return Ok(result);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error al guardar detección: " + ex.Message });
            }
        }
    }
}

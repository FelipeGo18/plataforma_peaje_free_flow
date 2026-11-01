using FreeFlow.Api.Seguridad;
using Microsoft.AspNetCore.Authorization;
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
        /// <remarks>
        /// Registro de lecturas sin cobro (tabla detecciones). El cobro va por POST /api/transitos.
        /// Exige X-Portico-Key salvo en modo simulación (RN-34).
        /// </remarks>
        [HttpPost]
        [AllowAnonymous] // La Jetson no tiene sesión de usuario: la autentica X-Portico-Key (filtro de abajo).
        [ServiceFilter(typeof(PorticoAutorizadoFilter))]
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
            catch (Exception)
            {
                return StatusCode(500, new { message = "Error al guardar la detección." });
            }
        }
    }
}

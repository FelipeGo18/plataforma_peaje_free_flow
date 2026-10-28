using FreeFlow.Api.Seguridad;
using FreeFlow.Core.DTOs.Vehiculos;
using FreeFlow.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace FreeFlow.Api.Controllers.Vehiculos
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class VehiculosController : ControllerBase
    {
        private readonly IVehiculosService _vehiculosService;

        public VehiculosController(IVehiculosService vehiculosService)
        {
            _vehiculosService = vehiculosService;
        }

        private string GetUserId() =>
            User.FindFirstValue("sub") ?? User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? throw new UnauthorizedAccessException("No se pudo obtener el usuario.");

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var userId = GetUserId();
            var vehiculos = await _vehiculosService.GetByUserAsync(userId);
            return Ok(vehiculos);
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateVehiculoDto dto)
        {
            try
            {
                var userId = GetUserId();
                var vehiculo = await _vehiculosService.CreateAsync(userId, dto);
                return CreatedAtAction(nameof(GetAll), vehiculo);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new { message = ex.Message });
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Update(string id, [FromBody] CreateVehiculoDto dto)
        {
            try
            {
                var userId = GetUserId();
                var vehiculo = await _vehiculosService.UpdateAsync(userId, id, dto);
                return Ok(vehiculo);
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

        /// <summary>Vehículos con categoría exenta por verificar (RN-10). Solo staff.</summary>
        [HttpGet("por-verificar")]
        [Authorize(Policy = Politicas.GestionOperativa)]
        public async Task<IActionResult> GetPorVerificar()
        {
            var vehiculos = await _vehiculosService.GetPorVerificarAsync();
            return Ok(vehiculos);
        }

        /// <summary>El staff confirma o corrige la categoría de un vehículo.</summary>
        [HttpPatch("{id}/verificar-categoria")]
        [Authorize(Policy = Politicas.GestionOperativa)]
        public async Task<IActionResult> VerificarCategoria(string id, [FromBody] VerificarCategoriaRequest req)
        {
            try
            {
                var vehiculo = await _vehiculosService.VerificarCategoriaAsync(id, req.Categoria);
                return Ok(vehiculo);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(string id)
        {
            try
            {
                var userId = GetUserId();
                await _vehiculosService.DeleteAsync(userId, id);
                return Ok(new { message = "Vehículo eliminado correctamente." });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
        }
    }

    public record VerificarCategoriaRequest(string Categoria);
}

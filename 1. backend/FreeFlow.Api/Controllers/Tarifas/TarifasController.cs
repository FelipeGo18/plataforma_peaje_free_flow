using FreeFlow.Core.DTOs.Tarifas;
using FreeFlow.Core.Interfaces;
using FreeFlow.Api.Seguridad;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FreeFlow.Api.Controllers.Tarifas
{
    [ApiController]
    [Route("api/[controller]")]
    public class TarifasController : ControllerBase
    {
        private readonly ITarifasService _tarifasService;

        public TarifasController(ITarifasService tarifasService)
        {
            _tarifasService = tarifasService;
        }

        [HttpGet]
        [AllowAnonymous]
        public async Task<IActionResult> GetVigentes()
        {
            var tarifas = await _tarifasService.GetVigentesAsync();
            return Ok(tarifas);
        }

        [HttpPost]
        [Authorize(Policy = Politicas.GestionTarifas)]
        public async Task<IActionResult> Create([FromBody] CreateTarifaDto dto)
        {
            try
            {
                var tarifa = await _tarifasService.CreateAsync(dto);
                return CreatedAtAction(nameof(GetVigentes), tarifa);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPut("{id}")]
        [Authorize(Policy = Politicas.GestionTarifas)]
        public async Task<IActionResult> Update(string id, [FromBody] CreateTarifaDto dto)
        {
            try
            {
                var tarifa = await _tarifasService.UpdateAsync(id, dto);
                return Ok(tarifa);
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
    }
}

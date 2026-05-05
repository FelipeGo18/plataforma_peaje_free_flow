using FreeFlow.Core.DTOs.Registro;
using FreeFlow.Core.DTOs.Vehiculos;
using FreeFlow.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace FreeFlow.Api.Controllers.Auth
{
    [ApiController]
    [Route("api/registro")]
    [Authorize]
    public class RegistroController : ControllerBase
    {
        private readonly IVehiculosService _vehiculosService;
        private readonly ICuentaService _cuentaService;

        public RegistroController(IVehiculosService vehiculosService, ICuentaService cuentaService)
        {
            _vehiculosService = vehiculosService;
            _cuentaService = cuentaService;
        }

        private string GetUserId() =>
            User.FindFirstValue("sub") ?? User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? throw new UnauthorizedAccessException();

        [HttpPost("completar")]
        public async Task<IActionResult> Completar([FromBody] RegistroCompletarDto dto)
        {
            var userId = GetUserId();

            foreach (var v in dto.Vehiculos)
            {
                try
                {
                    await _vehiculosService.CreateAsync(userId, new CreateVehiculoDto
                    {
                        Placa = v.Placa,
                        Marca = v.Marca,
                        Modelo = v.Modelo,
                        Anio = v.Anio,
                        Categoria = v.Categoria
                    });
                }
                catch (InvalidOperationException)
                {
                    // Placa ya registrada — ignorar duplicado en onboarding
                }
            }

            await _cuentaService.CrearCuentaInicialAsync(userId);

            return Ok(new { message = "Registro completado. Saldo inicial de $50.000 COP acreditado.", saldoInicial = 50000 });
        }
    }
}

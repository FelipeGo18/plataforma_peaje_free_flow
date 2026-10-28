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
            var rechazados = new List<object>();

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
                catch (Exception ex) when (ex is ArgumentException or InvalidOperationException)
                {
                    // Placa inválida, ya registrada o límite alcanzado: se informa sin abortar el registro.
                    rechazados.Add(new { placa = v.Placa, motivo = ex.Message });
                }
            }

            var cuenta = await _cuentaService.CrearCuentaInicialAsync(userId);

            return Ok(new { message = "Registro completado.", saldoInicial = cuenta.Saldo, vehiculosRechazados = rechazados });
        }
    }
}

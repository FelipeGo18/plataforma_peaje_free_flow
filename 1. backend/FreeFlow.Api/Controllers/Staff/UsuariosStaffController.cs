using FreeFlow.Api.Seguridad;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using FreeFlow.Core.DTOs.Staff;
using FreeFlow.Core.Interfaces;

namespace FreeFlow.Api.Controllers.Staff
{
    [ApiController]
    [Route("api/staff/[controller]")]
    [Authorize(Policy = Politicas.Administracion)]
    public class UsuariosController : ControllerBase
    {
        private readonly IStaffService _staffService;

        public UsuariosController(IStaffService staffService)
        {
            _staffService = staffService;
        }

        [HttpGet]
        public async Task<IActionResult> GetUsuarios()
        {
            var usuarios = await _staffService.GetUsuariosAsync();
            return Ok(usuarios);
        }

        [HttpGet("filter")]
        public async Task<IActionResult> GetUsuariosFiltrados(
            [FromQuery(Name = "nombre")] string? nombre, 
            [FromQuery(Name = "estado")] string? estado, 
            [FromQuery(Name = "rolId")] Guid? rolId, 
            [FromQuery(Name = "fechaDesde")] DateTime? fechaDesde, 
            [FromQuery(Name = "fechaHasta")] DateTime? fechaHasta)
        {
            var usuarios = await _staffService.GetUsuariosFiltradosAsync(nombre, estado, rolId, fechaDesde, fechaHasta);
            return Ok(usuarios);
        }

        [HttpGet("{id:guid}")]
        public async Task<IActionResult> GetUsuarioById(Guid id)
        {
            var usuario = await _staffService.GetUsuarioByIdAsync(id);

            if (usuario == null)
                return NotFound(new { message = "Usuario no encontrado" });

            return Ok(usuario);
        }

        [HttpPost]
        public async Task<IActionResult> CreateUsuario([FromBody] CreateStaffUserDto request)
        {
            var newId = await _staffService.CreateUsuarioAsync(request);
            return CreatedAtAction(nameof(GetUsuarioById), new { id = newId }, new { id = newId });
        }

        [HttpPut("{id:guid}")]
        public async Task<IActionResult> UpdateUsuario(Guid id, [FromBody] UpdateStaffDto request)
        {
            var token = Request.Headers["Authorization"].ToString();
            var updated = await _staffService.UpdateUsuarioAsync(id, request, token);

            if (!updated)
                return NotFound(new { message = "Usuario no encontrado" });

            return Ok(new { message = "Usuario actualizado correctamente" });
        }

        [HttpPatch("{id:guid}/bloquear")]
        public async Task<IActionResult> BloquearUsuario(Guid id)
        {
            var token = Request.Headers["Authorization"].ToString();
            var result = await _staffService.BloquearUsuarioAsync(id, token);

            if (!result)
                return NotFound(new { message = "Usuario no encontrado" });

            return Ok(new { message = "Usuario bloqueado correctamente" });
        }

        [HttpPatch("{id:guid}/desbloquear")]
        public async Task<IActionResult> DesbloquearUsuario(Guid id)
        {
            var token = Request.Headers["Authorization"].ToString();
            var result = await _staffService.DesbloquearUsuarioAsync(id, token);

            if (!result)
                return NotFound(new { message = "Usuario no encontrado" });

            return Ok(new { message = "Usuario desbloqueado correctamente" });
        }

        [HttpDelete("{id:guid}")]
        public async Task<IActionResult> DeleteUsuario(Guid id)
        {
            var token = Request.Headers["Authorization"].ToString();
            await _staffService.DeleteUsuarioAsync(id, token);
            return NoContent();
        }
    }
}
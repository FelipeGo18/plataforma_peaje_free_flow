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
    public class RolesController : ControllerBase
    {
        private readonly IRolesService _rolesService;

        public RolesController(IRolesService rolesService)
        {
            _rolesService = rolesService;
        }

        [HttpGet]
        public async Task<IActionResult> GetRoles()
        {
            var roles = await _rolesService.GetRolesAsync();
            return Ok(roles);
        }

        [HttpPost]
        public async Task<IActionResult> CreateRol([FromBody] RoleDto request)
        {
            var newId = await _rolesService.CreateRolAsync(request);
            return CreatedAtAction(nameof(GetRoles), new { id = newId }, new { id = newId });
        }

        [HttpPut("{id:guid}")]
        public async Task<IActionResult> UpdateRol(Guid id, [FromBody] RoleDto request)
        {
            var updated = await _rolesService.UpdateRolAsync(id, request);

            if (!updated)
                return NotFound(new { message = "Rol no encontrado" });

            return Ok(new { message = "Rol actualizado correctamente" });
        }

        [HttpDelete("{id:guid}")]
        public async Task<IActionResult> DeleteRol(Guid id)
        {
            var deleted = await _rolesService.DeleteRolAsync(id);

            if (!deleted)
                return NotFound(new { message = "Rol no encontrado" });

            return NoContent();
        }
    }
}
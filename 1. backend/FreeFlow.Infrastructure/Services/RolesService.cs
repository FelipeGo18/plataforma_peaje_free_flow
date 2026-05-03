// FreeFlow.Infrastructure/Services/RolesService.cs
using FreeFlow.Core.DTOs.Staff;
using FreeFlow.Core.Interfaces;
using FreeFlow.Infrastructure.Models.Staff;

namespace FreeFlow.Infrastructure.Services
{
    public class RolesService : IRolesService
    {
        private readonly Supabase.Client _supabaseClient;

        public RolesService(Supabase.Client supabaseClient)
        {
            _supabaseClient = supabaseClient;
        }

        public async Task<List<RoleDto>> GetRolesAsync()
        {
            var response = await _supabaseClient.From<RolModel>().Get();

            return response.Models.Select(r => new RoleDto
            {
                Id            = r.Id,
                Nombre        = r.Nombre,
                Descripcion   = r.Descripcion,
                FechaCreacion = r.FechaCreacion
            }).ToList();
        }

        public async Task<Guid> CreateRolAsync(RoleDto request)
        {
            var nuevoRol = new RolModel
            {
                Nombre      = request.Nombre,
                Descripcion = request.Descripcion
            };

            var response = await _supabaseClient.From<RolModel>().Insert(nuevoRol);
            var creado = response.Models.FirstOrDefault();

            return creado?.Id ?? Guid.Empty;
        }

        public async Task<bool> UpdateRolAsync(Guid id, RoleDto request)
        {
            var rol = await _supabaseClient
                .From<RolModel>()
                .Where(r => r.Id == id)
                .Single();

            if (rol == null) return false;

            rol.Nombre      = request.Nombre;
            rol.Descripcion = request.Descripcion;

            await _supabaseClient.From<RolModel>().Update(rol);
            return true;
        }

        public async Task<bool> DeleteRolAsync(Guid id)
        {
            await _supabaseClient
                .From<RolModel>()
                .Where(r => r.Id == id)
                .Delete();

            return true;
        }
    }
}
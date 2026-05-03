// FreeFlow.Infrastructure/Services/StaffService.cs
using FreeFlow.Core.DTOs.Staff;
using FreeFlow.Core.Interfaces;
using FreeFlow.Infrastructure.Models.Staff;

namespace FreeFlow.Infrastructure.Services
{
    public class StaffService : IStaffService
    {
        private readonly Supabase.Client _supabaseClient;

        public StaffService(Supabase.Client supabaseClient)
        {
            _supabaseClient = supabaseClient;
        }

        public async Task<List<StaffUserDto>> GetUsuariosAsync()
        {
            var response = await _supabaseClient.From<UsuarioModel>().Get();

            return response.Models.Select(u => new StaffUserDto
            {
                Id            = u.Id,
                Nombre        = u.Nombre ?? "",
                Apellido      = u.Apellido ?? "",
                Email         = u.Email,
                Estado        = u.Estado,
                FechaCreacion = u.FechaCreacion
            }).ToList();
        }

        public async Task<StaffUserDto?> GetUsuarioByIdAsync(Guid id)
        {
            var usuario = await _supabaseClient
                .From<UsuarioModel>()
                .Where(u => u.Id == id)
                .Single();

            if (usuario == null) return null;

            return new StaffUserDto
            {
                Id            = usuario.Id,
                Nombre        = usuario.Nombre ?? "",
                Apellido      = usuario.Apellido ?? "",
                Email         = usuario.Email,
                Estado        = usuario.Estado,
                FechaCreacion = usuario.FechaCreacion
            };
        }

        public async Task<Guid> CreateUsuarioAsync(CreateStaffUserDto request)
        {
            var nuevoUsuario = new UsuarioModel
            {
                Nombre   = request.Nombre,
                Apellido = request.Apellido,
                Email    = request.Email,
                RolId    = request.RolId,
                Estado   = "activo"
            };

            var response = await _supabaseClient.From<UsuarioModel>().Insert(nuevoUsuario);
            var creado = response.Models.FirstOrDefault();

            return creado?.Id ?? Guid.Empty;
        }

        public async Task<bool> UpdateUsuarioAsync(Guid id, UpdateStaffDto request)
        {
            var usuario = await _supabaseClient
                .From<UsuarioModel>()
                .Where(u => u.Id == id)
                .Single();

            if (usuario == null) return false;

            if (request.Nombre   != null) usuario.Nombre   = request.Nombre;
            if (request.Apellido != null) usuario.Apellido = request.Apellido;
            if (request.RolId    != null) usuario.RolId    = request.RolId;

            await _supabaseClient.From<UsuarioModel>().Update(usuario);
            return true;
        }

        public async Task<bool> BloquearUsuarioAsync(Guid id)
        {
            var usuario = await _supabaseClient
                .From<UsuarioModel>()
                .Where(u => u.Id == id)
                .Single();

            if (usuario == null) return false;

            usuario.Estado = "bloqueado";
            await _supabaseClient.From<UsuarioModel>().Update(usuario);
            return true;
        }

        public async Task<bool> DesbloquearUsuarioAsync(Guid id)
        {
            var usuario = await _supabaseClient
                .From<UsuarioModel>()
                .Where(u => u.Id == id)
                .Single();

            if (usuario == null) return false;

            usuario.Estado = "activo";
            await _supabaseClient.From<UsuarioModel>().Update(usuario);
            return true;
        }

        public async Task<bool> DeleteUsuarioAsync(Guid id)
        {
            await _supabaseClient
                .From<UsuarioModel>()
                .Where(u => u.Id == id)
                .Delete();

            return true;
        }
    }
}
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
            var rolesResponse = await _supabaseClient.From<RolModel>().Get();
            var rolesById = rolesResponse.Models.ToDictionary(r => r.Id, r => r.Nombre);

            return response.Models.Select(u => new StaffUserDto
            {
                Id            = u.Id,
                Nombre        = u.Nombre ?? "",
                Apellido      = u.Apellido ?? "",
                Email         = u.Email,
                RolId         = u.RolId,
                Rol           = u.RolId != null && rolesById.TryGetValue(u.RolId.Value, out var rolNombre) ? rolNombre.ToLowerInvariant() : "",
                Estado        = u.Estado,
                FechaCreacion = u.FechaCreacion
            }).ToList();
        }

        public async Task<List<StaffUserDto>> GetUsuariosFiltradosAsync(string? nombre, string? estado, Guid? rolId, DateTime? fechaDesde, DateTime? fechaHasta)
        {
            Console.WriteLine($"[StaffService] Filtrando -> Nombre: {nombre}, Estado: {estado}, RolId: {rolId}, Desde: {fechaDesde}, Hasta: {fechaHasta}");
            
            var query = _supabaseClient.From<UsuarioModel>().Select("*");

            if (!string.IsNullOrWhiteSpace(nombre))
            {
                query = query.Filter("nombre", Supabase.Postgrest.Constants.Operator.ILike, $"%{nombre}%");
            }

            if (!string.IsNullOrWhiteSpace(estado))
            {
                query = query.Filter("estado", Supabase.Postgrest.Constants.Operator.Equals, estado.ToLower());
            }

            if (rolId.HasValue && rolId != Guid.Empty)
            {
                // Usamos la cadena del GUID para asegurar compatibilidad en el filtro
                query = query.Filter("rol_id", Supabase.Postgrest.Constants.Operator.Equals, rolId.Value.ToString());
            }

            if (fechaDesde.HasValue)
            {
                // Desde el primer segundo del día (00:00:00)
                string desdeStr = fechaDesde.Value.ToString("yyyy-MM-ddT00:00:00Z");
                query = query.Filter("created_at", Supabase.Postgrest.Constants.Operator.GreaterThanOrEqual, desdeStr);
            }

            if (fechaHasta.HasValue)
            {
                // Hasta el último segundo del día (23:59:59)
                string hastaStr = fechaHasta.Value.ToString("yyyy-MM-ddT23:59:59Z");
                query = query.Filter("created_at", Supabase.Postgrest.Constants.Operator.LessThanOrEqual, hastaStr);
            }

            var response = await query.Get();
            Console.WriteLine($"[StaffService] Resultados encontrados: {response.Models.Count}");
            var rolesResponse = await _supabaseClient.From<RolModel>().Get();
            var rolesById = rolesResponse.Models.ToDictionary(r => r.Id, r => r.Nombre);

            return response.Models.Select(u => new StaffUserDto
            {
                Id            = u.Id,
                Nombre        = u.Nombre ?? "",
                Apellido      = u.Apellido ?? "",
                Email         = u.Email,
                RolId         = u.RolId,
                Rol           = u.RolId != null && rolesById.TryGetValue(u.RolId.Value, out var rolNombre) ? rolNombre.ToLowerInvariant() : "",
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

            string rolNombre = "";
            if (usuario.RolId != null)
            {
                var rolResponse = await _supabaseClient
                    .From<RolModel>()
                    .Where(r => r.Id == usuario.RolId.Value)
                    .Get();

                rolNombre = rolResponse.Models.FirstOrDefault()?.Nombre.ToLowerInvariant() ?? "";
            }

            return new StaffUserDto
            {
                Id            = usuario.Id,
                Nombre        = usuario.Nombre ?? "",
                Apellido      = usuario.Apellido ?? "",
                Email         = usuario.Email,
                RolId         = usuario.RolId,
                Rol           = rolNombre,
                Estado        = usuario.Estado,
                FechaCreacion = usuario.FechaCreacion
            };
        }

        public async Task<Guid> CreateUsuarioAsync(CreateStaffUserDto request)
        {
            var session = await _supabaseClient.Auth.SignUp(request.Email, request.Password);

            if (session?.User?.Id == null)
                throw new Exception("No se pudo crear la cuenta de autenticación del usuario");

            var userId = Guid.Parse(session.User.Id);
            var nuevoUsuario = new UsuarioModel
            {
                Id       = userId,
                Nombre   = request.Nombre,
                Apellido = request.Apellido,
                Email    = request.Email,
                RolId    = request.RolId,
                Estado   = "activo"
            };

            await _supabaseClient.From<UsuarioModel>().Insert(nuevoUsuario);

            return userId;
        }

        public async Task<bool> UpdateUsuarioAsync(Guid id, UpdateStaffDto request, string adminToken = "")
        {
            // Autenticar con el token del admin para satisfacer RLS
            if (!string.IsNullOrWhiteSpace(adminToken))
            {
                var cleanToken = adminToken.Replace("Bearer ", "").Trim();
                if (!string.IsNullOrEmpty(cleanToken))
                {
                    await _supabaseClient.Auth.GetUser(cleanToken);
                }
            }

            try
            {
                var usuario = await _supabaseClient
                    .From<UsuarioModel>()
                    .Where(u => u.Id == id)
                    .Single();

                if (usuario == null) return false;

                if (request.Nombre != null) usuario.Nombre = request.Nombre;
                if (request.Apellido != null) usuario.Apellido = request.Apellido;
                if (request.RolId != null) usuario.RolId = request.RolId;
                if (request.Estado != null) usuario.Estado = request.Estado;

                var response = await _supabaseClient
                    .From<UsuarioModel>()
                    .Update(usuario);

                return response.ResponseMessage?.IsSuccessStatusCode ?? false;
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error en UpdateUsuarioAsync: {ex.Message}");
                return false;
            }
        }

        public async Task<bool> BloquearUsuarioAsync(Guid id, string adminToken = "")
        {
            if (!string.IsNullOrWhiteSpace(adminToken))
            {
                var cleanToken = adminToken.Replace("Bearer ", "").Trim();
                if (!string.IsNullOrEmpty(cleanToken))
                    await _supabaseClient.Auth.GetUser(cleanToken);
            }

            var usuario = await _supabaseClient
                .From<UsuarioModel>()
                .Where(u => u.Id == id)
                .Single();

            if (usuario == null) return false;

            usuario.Estado = "bloqueado";
            await _supabaseClient.From<UsuarioModel>().Update(usuario);
            return true;
        }

        public async Task<bool> DesbloquearUsuarioAsync(Guid id, string adminToken = "")
        {
            if (!string.IsNullOrWhiteSpace(adminToken))
            {
                var cleanToken = adminToken.Replace("Bearer ", "").Trim();
                if (!string.IsNullOrEmpty(cleanToken))
                    await _supabaseClient.Auth.GetUser(cleanToken);
            }

            var usuario = await _supabaseClient
                .From<UsuarioModel>()
                .Where(u => u.Id == id)
                .Single();

            if (usuario == null) return false;

            usuario.Estado = "activo";
            await _supabaseClient.From<UsuarioModel>().Update(usuario);
            return true;
        }

        public async Task<bool> DeleteUsuarioAsync(Guid id, string adminToken = "")
        {
            if (!string.IsNullOrWhiteSpace(adminToken))
            {
                var cleanToken = adminToken.Replace("Bearer ", "").Trim();
                if (!string.IsNullOrEmpty(cleanToken))
                    await _supabaseClient.Auth.GetUser(cleanToken);
            }

            await _supabaseClient
                .From<UsuarioModel>()
                .Where(u => u.Id == id)
                .Delete();

            return true;
        }
    }
}
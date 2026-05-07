// FreeFlow.Infrastructure/Services/StaffService.cs
using FreeFlow.Core.DTOs.Staff;
using FreeFlow.Core.Interfaces;
using FreeFlow.Infrastructure.Models.Staff;
using Microsoft.Extensions.Configuration;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;

namespace FreeFlow.Infrastructure.Services
{
    public class StaffService : IStaffService
    {
        private readonly Supabase.Client _supabaseClient;
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly string _supabaseUrl;
        private readonly string _supabaseAnonKey;

        public StaffService(Supabase.Client supabaseClient, IHttpClientFactory httpClientFactory, IConfiguration configuration)
        {
            _supabaseClient = supabaseClient;
            _httpClientFactory = httpClientFactory;
            _supabaseUrl = configuration["Supabase:Url"] ?? throw new InvalidOperationException("Supabase:Url not configured");
            _supabaseAnonKey = configuration["Supabase:Key"] ?? throw new InvalidOperationException("Supabase:Key not configured");
        }

        // ── Helpers para REST directo a Supabase ───────────────────────────────
        /// <summary>
        /// Crea un HttpClient configurado con la service_role key como Authorization Bearer,
        /// lo que bypasea RLS en Supabase y permite operaciones admin sin restricciones.
        /// </summary>
        private HttpClient CreateSupabaseAdminClient()
        {
            var client = _httpClientFactory.CreateClient();
            // Usar la service_role key tanto como apikey como Authorization Bearer → bypasea RLS
            client.DefaultRequestHeaders.Add("apikey", _supabaseAnonKey);
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", _supabaseAnonKey);
            client.DefaultRequestHeaders.Add("Prefer", "return=minimal");
            return client;
        }

        private async Task<bool> PatchUsuarioAsync(Guid id, object patch, string adminToken)
        {
            var client = CreateSupabaseAdminClient();
            var url = $"{_supabaseUrl}/rest/v1/usuarios?id=eq.{id}";
            var json = JsonSerializer.Serialize(patch, new JsonSerializerOptions
            {
                PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower,
                DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull
            });
            var content = new StringContent(json, Encoding.UTF8, "application/json");
            var response = await client.PatchAsync(url, content);
            var statusCode = (int)response.StatusCode;
            Console.WriteLine($"[StaffService] PATCH /usuarios?id=eq.{id} -> HTTP {statusCode} {response.ReasonPhrase}");
            if (!response.IsSuccessStatusCode)
            {
                var body = await response.Content.ReadAsStringAsync();
                Console.WriteLine($"[StaffService] Response body: {body}");
            }
            return response.IsSuccessStatusCode;
        }

        // ── Reads (usan el SDK) ────────────────────────────────────────────────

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
                query = query.Filter("nombre", Supabase.Postgrest.Constants.Operator.ILike, $"%{nombre}%");

            if (!string.IsNullOrWhiteSpace(estado))
                query = query.Filter("estado", Supabase.Postgrest.Constants.Operator.Equals, estado.ToLower());

            if (rolId.HasValue && rolId != Guid.Empty)
                query = query.Filter("rol_id", Supabase.Postgrest.Constants.Operator.Equals, rolId.Value.ToString());

            if (fechaDesde.HasValue)
                query = query.Filter("created_at", Supabase.Postgrest.Constants.Operator.GreaterThanOrEqual, fechaDesde.Value.ToString("yyyy-MM-ddT00:00:00Z"));

            if (fechaHasta.HasValue)
                query = query.Filter("created_at", Supabase.Postgrest.Constants.Operator.LessThanOrEqual, fechaHasta.Value.ToString("yyyy-MM-ddT23:59:59Z"));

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

        // ── Writes (usan REST directo con token del admin) ─────────────────────

        public async Task<Guid> CreateUsuarioAsync(CreateStaffUserDto request)
        {
            var session = await _supabaseClient.Auth.SignUp(request.Email, request.Password);

            if (session?.User?.Id == null)
                throw new Exception("No se pudo crear la cuenta de autenticación del usuario");

            var userId = Guid.Parse(session.User.Id);

            // Si no se proporcionó RolId, buscar el rol "cliente" por defecto
            Guid? rolId = request.RolId != Guid.Empty ? request.RolId : null;
            if (rolId == null)
            {
                var rolesResp = await _supabaseClient.From<RolModel>()
                    .Filter("nombre", Supabase.Postgrest.Constants.Operator.ILike, "cliente")
                    .Get();
                rolId = rolesResp.Models.FirstOrDefault()?.Id;
            }

            var nuevoUsuario = new UsuarioModel
            {
                Id       = userId,
                Nombre   = request.Nombre,
                Apellido = request.Apellido,
                Email    = request.Email,
                RolId    = rolId,
                Estado   = "activo"
            };

            await _supabaseClient.From<UsuarioModel>().Insert(nuevoUsuario);

            return userId;
        }

        public async Task<bool> UpdateUsuarioAsync(Guid id, UpdateStaffDto request, string adminToken = "")
        {
            // Construir patch solo con los campos proporcionados
            var patch = new Dictionary<string, object?>();
            if (request.Nombre != null)   patch["nombre"]   = request.Nombre;
            if (request.Apellido != null) patch["apellido"] = request.Apellido;
            if (request.RolId != null)    patch["rol_id"]   = request.RolId.ToString();
            if (request.Estado != null)   patch["estado"]   = request.Estado;

            if (patch.Count == 0) return true; // Nada que actualizar

            if (string.IsNullOrWhiteSpace(adminToken))
            {
                Console.WriteLine("[StaffService] UpdateUsuario: adminToken vacío, usando SDK sin autenticación");
                // Fallback al SDK
                try
                {
                    var usuario = await _supabaseClient.From<UsuarioModel>().Where(u => u.Id == id).Single();
                    if (usuario == null) return false;
                    if (request.Nombre != null)   usuario.Nombre   = request.Nombre;
                    if (request.Apellido != null)  usuario.Apellido = request.Apellido;
                    if (request.RolId != null)     usuario.RolId    = request.RolId;
                    if (request.Estado != null)    usuario.Estado   = request.Estado;
                    var resp = await _supabaseClient.From<UsuarioModel>().Where(u => u.Id == id).Update(usuario);
                    return resp.ResponseMessage?.IsSuccessStatusCode ?? false;
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"[StaffService] Error en UpdateUsuario (SDK fallback): {ex.Message}");
                    return false;
                }
            }

            return await PatchUsuarioAsync(id, patch, adminToken);
        }

        public async Task<bool> BloquearUsuarioAsync(Guid id, string adminToken = "")
        {
            var patch = new { estado = "bloqueado" };
            if (!string.IsNullOrWhiteSpace(adminToken))
                return await PatchUsuarioAsync(id, patch, adminToken);

            // Fallback sin token
            Console.WriteLine("[StaffService] BloquearUsuario: sin adminToken, intentando SDK");
            var usuario = await _supabaseClient.From<UsuarioModel>().Where(u => u.Id == id).Single();
            if (usuario == null) return false;
            usuario.Estado = "bloqueado";
            var response = await _supabaseClient.From<UsuarioModel>().Where(u => u.Id == id).Update(usuario);
            return response.ResponseMessage?.IsSuccessStatusCode ?? false;
        }

        public async Task<bool> DesbloquearUsuarioAsync(Guid id, string adminToken = "")
        {
            var patch = new { estado = "activo" };
            if (!string.IsNullOrWhiteSpace(adminToken))
                return await PatchUsuarioAsync(id, patch, adminToken);

            // Fallback sin token
            Console.WriteLine("[StaffService] DesbloquearUsuario: sin adminToken, intentando SDK");
            var usuario = await _supabaseClient.From<UsuarioModel>().Where(u => u.Id == id).Single();
            if (usuario == null) return false;
            usuario.Estado = "activo";
            var response = await _supabaseClient.From<UsuarioModel>().Where(u => u.Id == id).Update(usuario);
            return response.ResponseMessage?.IsSuccessStatusCode ?? false;
        }

        public async Task<bool> DeleteUsuarioAsync(Guid id, string adminToken = "")
        {
            if (!string.IsNullOrWhiteSpace(adminToken))
            {
                var client = CreateSupabaseAdminClient();
                var url = $"{_supabaseUrl}/rest/v1/usuarios?id=eq.{id}";
                var response = await client.DeleteAsync(url);
                Console.WriteLine($"[StaffService] DELETE /usuarios?id=eq.{id} -> HTTP {(int)response.StatusCode}");
                return response.IsSuccessStatusCode;
            }

            await _supabaseClient.From<UsuarioModel>().Where(u => u.Id == id).Delete();
            return true;
        }
    }
}
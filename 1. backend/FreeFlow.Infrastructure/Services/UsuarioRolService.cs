using FreeFlow.Core.Interfaces;
using FreeFlow.Domain.Seguridad;
using FreeFlow.Infrastructure.Models.Staff;
using Microsoft.Extensions.Caching.Memory;
using Supabase;

namespace FreeFlow.Infrastructure.Services
{
    public class UsuarioRolService : IUsuarioRolService
    {
        private static readonly TimeSpan DuracionCache = TimeSpan.FromSeconds(60);

        private readonly Client _supabase;
        private readonly IMemoryCache _cache;

        public UsuarioRolService(Client supabase, IMemoryCache cache)
        {
            _supabase = supabase;
            _cache = cache;
        }

        public async Task<string?> GetRolAsync(string userId)
        {
            if (!Guid.TryParse(userId, out var id)) return null;

            var cacheKey = $"rol_usuario_{id}";
            if (_cache.TryGetValue(cacheKey, out string? rolEnCache)) return rolEnCache;

            var usuarioResp = await _supabase.From<UsuarioModel>().Where(u => u.Id == id).Get();
            var usuario = usuarioResp.Models.FirstOrDefault();

            string? rol = null;
            // Un usuario bloqueado no conserva permisos de staff.
            if (usuario?.RolId != null && !string.Equals(usuario.Estado, "bloqueado", StringComparison.OrdinalIgnoreCase))
            {
                var rolResp = await _supabase.From<RolModel>().Where(r => r.Id == usuario.RolId.Value).Get();
                rol = Roles.Normalizar(rolResp.Models.FirstOrDefault()?.Nombre);
            }

            _cache.Set(cacheKey, rol, DuracionCache);
            return rol;
        }
    }
}

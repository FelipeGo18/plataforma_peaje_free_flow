using FreeFlow.Api.Seguridad;
using FreeFlow.Core.Interfaces;
using FreeFlow.Domain.Seguridad;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace FreeFlow.Api.Hubs
{
    /// <summary>
    /// Feed en vivo de tránsitos. Requiere JWT (por query string access_token en WebSocket)
    /// y solo el staff puede unirse al grupo "operadores" (RN-35).
    /// </summary>
    [Authorize]
    public class TransitosHub : Hub
    {
        public const string HubUrl = "/hubs/transitos";
        public const string GrupoOperadores = "operadores";
        public const string EventoNuevoTransito = "NuevoTransito";

        private readonly IUsuarioRolService _roles;

        public TransitosHub(IUsuarioRolService roles) => _roles = roles;

        public async Task JoinOperadores()
        {
            var userId = Context.User != null ? Politicas.UserId(Context.User) : null;
            var rol = userId != null ? await _roles.GetRolAsync(userId) : null;

            if (!Roles.Pertenece(rol, Roles.Staff))
                throw new HubException("Solo el staff puede recibir el feed de tránsitos.");

            await Groups.AddToGroupAsync(Context.ConnectionId, GrupoOperadores);
        }

        public async Task LeaveOperadores()
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, GrupoOperadores);
        }
    }
}

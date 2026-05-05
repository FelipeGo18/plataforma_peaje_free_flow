using Microsoft.AspNetCore.SignalR;

namespace FreeFlow.Api.Hubs
{
    public class TransitosHub : Hub
    {
        public const string HubUrl = "/hubs/transitos";

        public async Task JoinOperadores()
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, "operadores");
        }

        public async Task LeaveOperadores()
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, "operadores");
        }
    }
}

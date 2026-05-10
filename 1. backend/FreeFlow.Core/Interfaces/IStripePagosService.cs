using FreeFlow.Core.DTOs.Transitos;
using System.Threading.Tasks;

namespace FreeFlow.Core.Interfaces
{
    public interface IStripePagosService
    {
        Task<string> CrearSetupIntentAsync(string userId, string email, string nombre);
        Task<bool> CobrarPeajeAsync(string userId, decimal monto, string descripcion);
        Task<object?> GetSavedCardAsync(string userId);
        Task UpdatePaymentMethodAsync(string userId, string paymentMethodId);
    }
}

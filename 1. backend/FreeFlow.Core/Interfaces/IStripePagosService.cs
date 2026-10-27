namespace FreeFlow.Core.Interfaces
{
    public interface IStripePagosService
    {
        Task<string> CrearSetupIntentAsync(string userId, string email, string nombre);

        /// <summary>
        /// Cobra <paramref name="monto"/> COP a la tarjeta guardada (off-session).
        /// <paramref name="idempotencyKey"/> evita cobrar dos veces el mismo intento (RN-15).
        /// </summary>
        Task<bool> CobrarPeajeAsync(string userId, decimal monto, string descripcion, string idempotencyKey);

        Task<object?> GetSavedCardAsync(string userId);
        Task UpdatePaymentMethodAsync(string userId, string paymentMethodId);
    }
}

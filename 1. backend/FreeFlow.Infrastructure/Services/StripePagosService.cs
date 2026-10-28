using FreeFlow.Core.Interfaces;
using FreeFlow.Domain.Pagos;
using FreeFlow.Infrastructure.Models.Cuenta;
using Microsoft.Extensions.Logging;
using Stripe;
using Supabase;

namespace FreeFlow.Infrastructure.Services
{
    public class StripePagosService : IStripePagosService
    {
        private readonly Client _supabase;
        private readonly ICuentaService _cuentaService;
        private readonly ILogger<StripePagosService> _logger;

        public StripePagosService(Client supabase, ICuentaService cuentaService, ILogger<StripePagosService> logger)
        {
            _supabase = supabase;
            _cuentaService = cuentaService;
            _logger = logger;
        }

        public async Task<string> CrearSetupIntentAsync(string userId, string email, string nombre)
        {
            // La cuenta se crea con las mismas reglas que en el resto del sistema (sin saldo regalado fuera de simulación).
            await _cuentaService.CrearCuentaInicialAsync(userId);
            var cuenta = await GetCuentaAsync(userId)
                ?? throw new InvalidOperationException("No se pudo crear la cuenta del cliente.");

            var stripeCustomerId = cuenta.StripeCustomerId;

            if (string.IsNullOrEmpty(stripeCustomerId))
            {
                var customerOptions = new CustomerCreateOptions
                {
                    Email = email,
                    Name = nombre,
                    Metadata = new Dictionary<string, string> { { "UserId", userId } }
                };
                var customer = await new CustomerService().CreateAsync(customerOptions);
                stripeCustomerId = customer.Id;

                cuenta.StripeCustomerId = stripeCustomerId;
                await _supabase.From<CuentaModel>().Update(cuenta);
            }

            var setupOptions = new SetupIntentCreateOptions
            {
                Customer = stripeCustomerId,
                Usage = "off_session",
                PaymentMethodTypes = new List<string> { "card" }
            };
            var setupIntent = await new SetupIntentService().CreateAsync(setupOptions);

            return setupIntent.ClientSecret;
        }

        public async Task<bool> CobrarPeajeAsync(string userId, decimal monto, string descripcion, string idempotencyKey)
        {
            try
            {
                var cuenta = await GetCuentaAsync(userId);
                if (cuenta == null || string.IsNullOrEmpty(cuenta.StripeCustomerId))
                    return false;

                var paymentMethodId = await ObtenerMetodoPagoAsync(cuenta);
                if (paymentMethodId == null)
                    return false;

                // Cobro en pesos colombianos, por el valor exacto de la tarifa (RN-14).
                var piOptions = new PaymentIntentCreateOptions
                {
                    Amount = Dinero.AUnidadMenor(monto),
                    Currency = Dinero.MonedaPasarela,
                    Customer = cuenta.StripeCustomerId,
                    PaymentMethod = paymentMethodId,
                    OffSession = true,
                    Confirm = true,
                    Description = descripcion
                };

                // Misma clave = mismo cargo: un reintento nunca cobra dos veces (RN-15).
                var requestOptions = new RequestOptions { IdempotencyKey = idempotencyKey };
                var paymentIntent = await new PaymentIntentService().CreateAsync(piOptions, requestOptions);

                return paymentIntent.Status == "succeeded";
            }
            catch (StripeException ex)
            {
                _logger.LogWarning("Stripe rechazó el cobro de {Monto} COP a {UserId}: {Code} {Mensaje}",
                    monto, userId, ex.StripeError?.Code, ex.Message);
                return false;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error inesperado cobrando {Monto} COP a {UserId}", monto, userId);
                return false;
            }
        }

        public async Task<object?> GetSavedCardAsync(string userId)
        {
            var cuenta = await GetCuentaAsync(userId);
            if (cuenta == null || string.IsNullOrEmpty(cuenta.StripeCustomerId))
                return null;

            var paymentMethods = await new PaymentMethodService().ListAsync(new PaymentMethodListOptions
            {
                Customer = cuenta.StripeCustomerId,
                Type = "card"
            });
            var pm = paymentMethods.FirstOrDefault(p => p.Id == cuenta.StripePaymentMethodId)
                     ?? paymentMethods.FirstOrDefault();

            if (pm == null) return null;

            return new
            {
                pm.Id,
                Brand = pm.Card.Brand,
                Last4 = pm.Card.Last4,
                ExpMonth = pm.Card.ExpMonth,
                ExpYear = pm.Card.ExpYear
            };
        }

        public async Task UpdatePaymentMethodAsync(string userId, string paymentMethodId)
        {
            var cuenta = await GetCuentaAsync(userId);
            if (cuenta == null || string.IsNullOrEmpty(cuenta.StripeCustomerId))
                throw new InvalidOperationException("El cliente no tiene una cuenta de Stripe asociada.");

            await new PaymentMethodService().AttachAsync(paymentMethodId, new PaymentMethodAttachOptions
            {
                Customer = cuenta.StripeCustomerId
            });

            cuenta.StripePaymentMethodId = paymentMethodId;
            await _supabase.From<CuentaModel>().Update(cuenta);

            await new CustomerService().UpdateAsync(cuenta.StripeCustomerId, new CustomerUpdateOptions
            {
                InvoiceSettings = new CustomerInvoiceSettingsOptions { DefaultPaymentMethod = paymentMethodId }
            });
        }

        /// <summary>La tarjeta marcada como principal; si no hay, la primera guardada.</summary>
        private static async Task<string?> ObtenerMetodoPagoAsync(CuentaModel cuenta)
        {
            if (!string.IsNullOrEmpty(cuenta.StripePaymentMethodId))
                return cuenta.StripePaymentMethodId;

            var paymentMethods = await new PaymentMethodService().ListAsync(new PaymentMethodListOptions
            {
                Customer = cuenta.StripeCustomerId,
                Type = "card"
            });
            return paymentMethods.FirstOrDefault()?.Id;
        }

        private async Task<CuentaModel?> GetCuentaAsync(string userId)
        {
            var response = await _supabase.From<CuentaModel>().Where(c => c.UserId == userId).Get();
            return response.Models.FirstOrDefault();
        }
    }
}

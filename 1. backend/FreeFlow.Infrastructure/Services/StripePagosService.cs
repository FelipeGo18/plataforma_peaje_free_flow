using FreeFlow.Core.Interfaces;
using FreeFlow.Infrastructure.Models.Cuenta;
using Stripe;
using Supabase;

namespace FreeFlow.Infrastructure.Services
{
    public class StripePagosService : IStripePagosService
    {
        private readonly Client _supabase;
        private readonly IEmailService _emailService;

        public StripePagosService(Client supabase, IEmailService emailService)
        {
            _supabase = supabase;
            _emailService = emailService;
        }

        public async Task<string> CrearSetupIntentAsync(string userId, string email, string nombre)
        {
            // 1. Obtener la cuenta
            var response = await _supabase.From<CuentaModel>().Where(c => c.UserId == userId).Get();
            var cuenta = response.Models.FirstOrDefault();

            if (cuenta == null)
            {
                // Si no hay cuenta, la creamos vacía con saldo inicial para no fallar
                cuenta = new CuentaModel
                {
                    Id = Guid.NewGuid().ToString(),
                    UserId = userId,
                    Saldo = 50000m,
                    ActualizadoEn = DateTime.UtcNow
                };
                var insertResp = await _supabase.From<CuentaModel>().Insert(cuenta);
                cuenta = insertResp.Models.FirstOrDefault() ?? cuenta;
            }

            string stripeCustomerId = cuenta.StripeCustomerId;

            // 2. Si no tiene StripeCustomerId, crear Customer en Stripe
            if (string.IsNullOrEmpty(stripeCustomerId))
            {
                var customerOptions = new CustomerCreateOptions
                {
                    Email = email,
                    Name = nombre,
                    Metadata = new Dictionary<string, string> { { "UserId", userId } }
                };
                var customerService = new CustomerService();
                var customer = await customerService.CreateAsync(customerOptions);
                stripeCustomerId = customer.Id;

                // Guardar el CustomerId en Supabase
                cuenta.StripeCustomerId = stripeCustomerId;
                await _supabase.From<CuentaModel>().Update(cuenta);
            }

            // 3. Crear SetupIntent
            var setupOptions = new SetupIntentCreateOptions
            {
                Customer = stripeCustomerId,
                Usage = "off_session",
                PaymentMethodTypes = new List<string> { "card" }
            };
            var setupService = new SetupIntentService();
            var setupIntent = await setupService.CreateAsync(setupOptions);

            return setupIntent.ClientSecret;
        }

        public async Task<bool> CobrarPeajeAsync(string userId, decimal monto, string descripcion)
        {
            try
            {
                var response = await _supabase.From<CuentaModel>().Where(c => c.UserId == userId).Get();
                var cuenta = response.Models.FirstOrDefault();

                if (cuenta == null || string.IsNullOrEmpty(cuenta.StripeCustomerId))
                    return false; // No hay método de pago

                // Obtener métodos de pago del cliente
                var pmOptions = new PaymentMethodListOptions
                {
                    Customer = cuenta.StripeCustomerId,
                    Type = "card"
                };
                var pmService = new PaymentMethodService();
                var paymentMethods = await pmService.ListAsync(pmOptions);

                var paymentMethod = paymentMethods.FirstOrDefault();
                if (paymentMethod == null)
                    return false;

                // Convertir COP a centavos USD para Stripe (TRM aprox. 3800 COP/USD)
                // Stripe no soporta COP directamente; el mínimo cobrable es ~$0.50 USD
                const decimal TRM = 3800m;
                long amountCentsUsd = (long)Math.Round(monto / TRM * 100, 0);
                if (amountCentsUsd < 50) amountCentsUsd = 50; // mínimo Stripe: 50 centavos USD

                // Obtener email del customer para enviar recibo automático
                var customerService = new CustomerService();
                var customer = await customerService.GetAsync(cuenta.StripeCustomerId);
                var receiptEmail = customer?.Email;

                // Crear PaymentIntent off-session
                var piOptions = new PaymentIntentCreateOptions
                {
                    Amount = amountCentsUsd,
                    Currency = "usd",
                    Customer = cuenta.StripeCustomerId,
                    PaymentMethod = paymentMethod.Id,
                    OffSession = true,
                    Confirm = true,
                    Description = descripcion,
                    ReceiptEmail = receiptEmail  // Stripe envía recibo automáticamente al pagar
                };

                var piService = new PaymentIntentService();
                var paymentIntent = await piService.CreateAsync(piOptions);

                bool exitoso = paymentIntent.Status == "succeeded";

                if (exitoso && !string.IsNullOrEmpty(receiptEmail))
                {
                    _ = Task.Run(async () =>
                    {
                        try
                        {
                            await _emailService.EnviarReciboPeajeAsync(
                                receiptEmail,
                                descripcion.Contains("placa") ? descripcion.Split("placa ").Last() : "—",
                                descripcion.Contains("Peaje") ? descripcion.Split(" — ").First().Replace("Peaje ", "") : "—",
                                monto,
                                DateTime.UtcNow
                            );
                        }
                        catch (Exception ex)
                        {
                            Console.WriteLine($"[Email] Error enviando recibo: {ex.Message}");
                        }
                    });
                }

                return exitoso;
            }
            catch (StripeException ex)
            {
                // Log más detallado para debugging
                Console.WriteLine($"[Stripe Error] UserId: {userId}, Monto: {monto}, Code: {ex.StripeError?.Code}, Message: {ex.Message}");
                return false;
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error inesperado en Stripe: {ex.Message}");
                return false;
            }
        }

        public async Task<object?> GetSavedCardAsync(string userId)
        {
            var response = await _supabase.From<CuentaModel>().Where(c => c.UserId == userId).Get();
            var cuenta = response.Models.FirstOrDefault();

            if (cuenta == null || string.IsNullOrEmpty(cuenta.StripeCustomerId))
                return null;

            var pmOptions = new PaymentMethodListOptions
            {
                Customer = cuenta.StripeCustomerId,
                Type = "card"
            };
            var pmService = new PaymentMethodService();
            var paymentMethods = await pmService.ListAsync(pmOptions);
            var pm = paymentMethods.FirstOrDefault();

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
            var response = await _supabase.From<CuentaModel>().Where(c => c.UserId == userId).Get();
            var cuenta = response.Models.FirstOrDefault();

            if (cuenta == null || string.IsNullOrEmpty(cuenta.StripeCustomerId))
                throw new Exception("El cliente no tiene una cuenta de Stripe asociada.");

            var pmService = new PaymentMethodService();
            await pmService.AttachAsync(paymentMethodId, new PaymentMethodAttachOptions
            {
                Customer = cuenta.StripeCustomerId
            });

            cuenta.StripePaymentMethodId = paymentMethodId;
            await _supabase.From<CuentaModel>().Update(cuenta);

            var customerService = new CustomerService();
            await customerService.UpdateAsync(cuenta.StripeCustomerId, new CustomerUpdateOptions
            {
                InvoiceSettings = new CustomerInvoiceSettingsOptions { DefaultPaymentMethod = paymentMethodId }
            });
        }
    }
}

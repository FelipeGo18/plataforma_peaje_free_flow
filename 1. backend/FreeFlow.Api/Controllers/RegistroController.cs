using FreeFlow.Core.DTOs.Auth;
using FreeFlow.Core.Interfaces;
using FreeFlow.Infrastructure.Models.Cuenta;
using Microsoft.AspNetCore.Mvc;
using Stripe;
using System.Security.Claims;

namespace FreeFlow.Api.Controllers
{
    [ApiController]
    [Route("api/registro")]
    public class RegistroController : ControllerBase
    {
        private readonly IAuthService _authService;
        private readonly Supabase.Client _supabase;

        public RegistroController(IAuthService authService, Supabase.Client supabase)
        {
            _authService = authService;
            _supabase = supabase;
        }

        public class CompletarRegistroRequest
        {
            public string TipoPersona { get; set; } = string.Empty;
            public string Nombre { get; set; } = string.Empty;
            public string Documento { get; set; } = string.Empty;
            public string Telefono { get; set; } = string.Empty;
            // Hack para recibir el ID del payment method de Stripe
            public string? StripePaymentMethodId { get; set; }
            public string? Email { get; set; }
            public string? Password { get; set; }
        }

        [HttpPost("completar")]
        public async Task<IActionResult> Completar([FromBody] CompletarRegistroRequest request)
        {
            try
            {
                // Este endpoint idealmente crearía el usuario, guardaría los vehículos, 
                // y conectaría la cuenta con Stripe.
                // Simularemos la creación del Stripe Customer aquí si se proporciona un PaymentMethodId.

                if (!string.IsNullOrEmpty(request.StripePaymentMethodId))
                {
                    // 1. Crear el Customer en Stripe
                    var customerOptions = new CustomerCreateOptions
                    {
                        Email = request.Email ?? "cliente@ejemplo.com",
                        Name = request.Nombre,
                    };
                    var customerService = new CustomerService();
                    var customer = await customerService.CreateAsync(customerOptions);

                    // 2. Asociar el Payment Method al Customer
                    var pmService = new PaymentMethodService();
                    await pmService.AttachAsync(request.StripePaymentMethodId, new PaymentMethodAttachOptions
                    {
                        Customer = customer.Id
                    });

                    // 3. Crear / Actualizar la cuenta en Supabase para asociar el StripeCustomerId
                    var userId = User.FindFirstValue("sub") ?? "test-user-id";
                    var cuenta = new CuentaModel
                    {
                        Id = Guid.NewGuid().ToString(),
                        UserId = userId,
                        Saldo = 0,
                        ActualizadoEn = DateTime.UtcNow,
                        StripeCustomerId = customer.Id,
                        StripePaymentMethodId = request.StripePaymentMethodId
                    };
                    
                    // Insertamos o hacemos upsert
                    await _supabase.From<CuentaModel>().Insert(cuenta);
                }

                return Ok(new { message = "Registro completado exitosamente (Simulado)" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error al completar registro", error = ex.Message });
            }
        }
    }
}

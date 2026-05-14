using FreeFlow.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace FreeFlow.Api.Controllers.Pagos
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class PagosController : ControllerBase
    {
        private readonly IStripePagosService _pagosService;
        private readonly ITransitosService _transitosService;

        public PagosController(IStripePagosService pagosService, ITransitosService transitosService)
        {
            _pagosService = pagosService;
            _transitosService = transitosService;
        }

        private string? GetUserId() =>
            User.FindFirstValue("sub") ?? User.FindFirstValue(ClaimTypes.NameIdentifier);

        private string GetUserEmail() =>
            User.FindFirstValue("email") ?? User.FindFirstValue(ClaimTypes.Email) ?? "user@example.com";

        private string GetUserName() =>
            User.FindFirstValue("name") ?? User.FindFirstValue(ClaimTypes.Name) ?? "Usuario FreeFlow";

        [HttpPost("create-setup-intent")]
        public async Task<IActionResult> CreateSetupIntent()
        {
            var userId = GetUserId();
            if (string.IsNullOrEmpty(userId)) return Unauthorized();

            try
            {
                var clientSecret = await _pagosService.CrearSetupIntentAsync(userId, GetUserEmail(), GetUserName());
                return Ok(new { clientSecret });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error al comunicarse con Stripe", details = ex.Message });
            }
        }

        [HttpGet("metodo-pago")]
        public async Task<IActionResult> GetMetodoPago()
        {
            var userId = GetUserId();
            if (string.IsNullOrEmpty(userId)) return Unauthorized();

            try
            {
                var card = await _pagosService.GetSavedCardAsync(userId);
                return Ok(card);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error al obtener la tarjeta de Stripe", details = ex.Message });
            }
        }

        [HttpPost("pagar-transito/{id}")]
        public async Task<IActionResult> PagarTransito(string id)
        {
            var userId = GetUserId();
            if (string.IsNullOrEmpty(userId)) return Unauthorized();

            bool exitoso = await _transitosService.PagarPendienteAsync(userId, id);
            if (exitoso)
                return Ok(new { message = "Cobro realizado exitosamente." });
            else
                return BadRequest(new { message = "No se pudo realizar el cobro o la tarjeta fue declinada." });
        }

        [HttpPost("update-payment-method")]
        public async Task<IActionResult> UpdatePaymentMethod([FromBody] UpdatePaymentMethodRequest req)
        {
            var userId = GetUserId();
            if (string.IsNullOrEmpty(userId)) return Unauthorized();

            try
            {
                await _pagosService.UpdatePaymentMethodAsync(userId, req.PaymentMethodId);
                return Ok(new { message = "Método de pago actualizado." });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }
    }

    public record UpdatePaymentMethodRequest(string PaymentMethodId);
}

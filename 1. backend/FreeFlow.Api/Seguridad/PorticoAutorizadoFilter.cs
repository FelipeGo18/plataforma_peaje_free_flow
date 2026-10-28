using System.Security.Cryptography;
using System.Text;
using FreeFlow.Infrastructure.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace FreeFlow.Api.Seguridad
{
    /// <summary>
    /// Autentica al pórtico (Jetson) en los endpoints de ingesta con la cabecera X-Portico-Key (RN-34).
    /// En modo simulación (Simulacion:Habilitada=true) deja pasar sin clave, para las pruebas manuales.
    /// </summary>
    public sealed class PorticoAutorizadoFilter : IAsyncActionFilter
    {
        public const string Cabecera = "X-Portico-Key";

        private readonly IConfiguration _config;
        private readonly ILogger<PorticoAutorizadoFilter> _logger;

        public PorticoAutorizadoFilter(IConfiguration config, ILogger<PorticoAutorizadoFilter> logger)
        {
            _config = config;
            _logger = logger;
        }

        public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
        {
            if (ModoSimulacion.EstaHabilitado(_config))
            {
                await next();
                return;
            }

            var esperada = _config["Porticos:ApiKey"];
            var recibida = context.HttpContext.Request.Headers[Cabecera].ToString();

            if (string.IsNullOrEmpty(esperada) || string.IsNullOrEmpty(recibida) || !SonIguales(esperada, recibida))
            {
                _logger.LogWarning("Ingesta rechazada: clave de pórtico ausente o inválida desde {Ip}",
                    context.HttpContext.Connection.RemoteIpAddress);
                context.Result = new UnauthorizedObjectResult(new { message = "Clave de pórtico inválida." });
                return;
            }

            await next();
        }

        private static bool SonIguales(string a, string b) =>
            CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(a), Encoding.UTF8.GetBytes(b));
    }
}

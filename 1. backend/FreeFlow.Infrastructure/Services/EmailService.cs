using FreeFlow.Core.Interfaces;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;

namespace FreeFlow.Infrastructure.Services
{
    /// <summary>
    /// Recibos por correo vía API HTTP (Render bloquea SMTP saliente).
    /// Proveedor: Resend si hay Resend:ApiKey (necesita dominio propio para enviar a cualquiera);
    /// si no, Brevo con Brevo:ApiKey (basta verificar un remitente, p. ej. un Gmail, sin dominio).
    /// </summary>
    public class EmailService : IEmailService
    {
        private readonly IConfiguration _config;
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly ILogger<EmailService> _logger;

        public EmailService(IConfiguration config, IHttpClientFactory httpClientFactory, ILogger<EmailService> logger)
        {
            _config = config;
            _httpClientFactory = httpClientFactory;
            _logger = logger;
        }

        public async Task EnviarReciboPeajeAsync(string destinatario, string placa, string portico, decimal monto, DateTime fecha)
        {
            var resendKey = Configurado("Resend:ApiKey");
            var brevoKey  = Configurado("Brevo:ApiKey");
            if (resendKey == null && brevoKey == null)
            {
                _logger.LogWarning("Correo sin configurar (Resend:ApiKey o Brevo:ApiKey): recibo de {Placa} omitido.", placa);
                return;
            }
            var fromName = Configurado("Email:FromName") ?? "FreeFlow Peaje";

            // Colombia = UTC-5, sin horario de verano
            var fechaUtc      = fecha.Kind == DateTimeKind.Utc ? fecha : DateTime.SpecifyKind(fecha, DateTimeKind.Utc);
            var fechaColombia = fechaUtc.AddHours(-5);

            var montoFormato = monto.ToString("C0", new System.Globalization.CultureInfo("es-CO"));
            var fechaFormato = fechaColombia.ToString("dd 'de' MMMM 'de' yyyy, hh:mm tt",
                new System.Globalization.CultureInfo("es-CO"));

            var htmlBody = $"""
                <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;">
                  <div style="background:#C2410C;padding:32px;">
                    <h1 style="color:#ffffff;margin:0;font-size:26px;font-weight:800;">FreeFlow</h1>
                    <p style="color:#FFD6B3;margin:4px 0 0;font-size:12px;text-transform:uppercase;letter-spacing:2px;">Peaje Inteligente</p>
                  </div>
                  <div style="padding:32px;background:#ffffff;">
                    <p style="color:#374151;font-size:16px;margin-top:0;line-height:1.5;">Hola,<br>Tu paso por el p&#243;rtico fue registrado y cobrado exitosamente.</p>
                    <table style="width:100%;border-collapse:collapse;margin:24px 0;">
                      <tr style="border-bottom:1px solid #f3f4f6;">
                        <td style="padding:12px 0;color:#6b7280;font-size:14px;">Veh&#237;culo / Placa</td>
                        <td style="padding:12px 0;font-weight:800;font-family:monospace;font-size:18px;text-align:right;color:#C2410C;">{placa}</td>
                      </tr>
                      <tr style="border-bottom:1px solid #f3f4f6;">
                        <td style="padding:12px 0;color:#6b7280;font-size:14px;">P&#243;rtico de detecci&#243;n</td>
                        <td style="padding:12px 0;text-align:right;font-size:14px;color:#111827;font-weight:600;">{portico}</td>
                      </tr>
                      <tr style="border-bottom:1px solid #f3f4f6;">
                        <td style="padding:12px 0;color:#6b7280;font-size:14px;">Fecha y hora</td>
                        <td style="padding:12px 0;text-align:right;font-size:14px;color:#111827;">{fechaFormato}</td>
                      </tr>
                      <tr>
                        <td style="padding:20px 0;font-weight:800;font-size:16px;color:#111827;">Total Pagado</td>
                        <td style="padding:20px 0;font-weight:800;font-size:22px;text-align:right;color:#C2410C;">{montoFormato}</td>
                      </tr>
                    </table>
                    <div style="background:#fff7ed;padding:16px;border-radius:8px;border:1px solid #ffedd5;">
                      <p style="color:#9a3412;font-size:12px;margin:0;line-height:1.4;">Este es un comprobante oficial de pago generado autom&#225;ticamente por el sistema FreeFlow.</p>
                    </div>
                  </div>
                </div>
                """;

            var asunto = $"Recibo de peaje \u2014 {placa}";
            var http = _httpClientFactory.CreateClient();
            string proveedor, url;
            object payload;
            if (resendKey != null)
            {
                proveedor = "Resend";
                url = "https://api.resend.com/emails";
                var fromAddr = Configurado("Resend:FromAddress") ?? "onboarding@resend.dev";
                http.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", resendKey);
                payload = new { from = $"{fromName} <{fromAddr}>", to = new[] { destinatario }, subject = asunto, html = htmlBody };
            }
            else
            {
                proveedor = "Brevo";
                url = "https://api.brevo.com/v3/smtp/email";
                var fromAddr = Configurado("Brevo:FromAddress");
                if (fromAddr == null)
                {
                    _logger.LogWarning("Falta Brevo:FromAddress (remitente verificado en Brevo): recibo de {Placa} omitido.", placa);
                    return;
                }
                http.DefaultRequestHeaders.Add("api-key", brevoKey);
                payload = new
                {
                    sender = new { name = fromName, email = fromAddr },
                    to = new[] { new { email = destinatario } },
                    subject = asunto,
                    htmlContent = htmlBody
                };
            }

            var content  = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");
            var response = await http.PostAsync(url, content);

            if (response.IsSuccessStatusCode)
                _logger.LogInformation("Recibo de {Placa} enviado por {Proveedor}.", placa, proveedor);
            else
                _logger.LogWarning("{Proveedor} rechaz\u00f3 el recibo de {Placa}: HTTP {Status} {Respuesta}",
                    proveedor, placa, (int)response.StatusCode, await response.Content.ReadAsStringAsync());
        }

        /// <summary>Valor de configuraci\u00f3n, o null si falta o est\u00e1 vac\u00edo.</summary>
        private string? Configurado(string clave) =>
            string.IsNullOrWhiteSpace(_config[clave]) ? null : _config[clave];
    }
}

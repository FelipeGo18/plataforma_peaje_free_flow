using FreeFlow.Core.Interfaces;
using Microsoft.Extensions.Configuration;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;

namespace FreeFlow.Infrastructure.Services
{
    public class EmailService : IEmailService
    {
        private readonly IConfiguration _config;
        private readonly IHttpClientFactory _httpClientFactory;

        public EmailService(IConfiguration config, IHttpClientFactory httpClientFactory)
        {
            _config = config;
            _httpClientFactory = httpClientFactory;
        }

        public async Task EnviarReciboPeajeAsync(string destinatario, string placa, string portico, decimal monto, DateTime fecha)
        {
            var apiKey   = _config["Resend:ApiKey"];
            var fromName = _config["Email:FromName"] ?? "FreeFlow Peaje";
            var fromAddr = _config["Resend:FromAddress"] ?? "onboarding@resend.dev";

            if (string.IsNullOrWhiteSpace(apiKey))
            {
                Console.WriteLine("[Email] Resend:ApiKey no configurado — recibo omitido.");
                return;
            }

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

            var payload = new
            {
                from    = $"{fromName} <{fromAddr}>",
                to      = new[] { destinatario },
                subject = $"Recibo de peaje \u2014 {placa}",
                html    = htmlBody
            };

            var http = _httpClientFactory.CreateClient();
            http.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);

            var json     = JsonSerializer.Serialize(payload);
            var content  = new StringContent(json, Encoding.UTF8, "application/json");
            var response = await http.PostAsync("https://api.resend.com/emails", content);
            var respBody = await response.Content.ReadAsStringAsync();

            if (response.IsSuccessStatusCode)
                Console.WriteLine($"[Email] \u2713 Recibo enviado a {destinatario} para placa {placa} (Resend)");
            else
                Console.WriteLine($"[Email] \u2717 Resend error {(int)response.StatusCode}: {respBody}");
        }
    }
}

using FreeFlow.Core.Interfaces;
using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.Extensions.Configuration;
using MimeKit;

namespace FreeFlow.Infrastructure.Services
{
    public class EmailService : IEmailService
    {
        private readonly IConfiguration _config;

        public EmailService(IConfiguration config)
        {
            _config = config;
        }

        public async Task EnviarReciboPeajeAsync(string destinatario, string placa, string portico, decimal monto, DateTime fecha)
        {
            var gmailUser = _config["Email:GmailUser"];
            var gmailPass = _config["Email:GmailAppPassword"];
            var fromName  = _config["Email:FromName"] ?? "FreeFlow Peaje";

            if (string.IsNullOrEmpty(gmailUser) || string.IsNullOrEmpty(gmailPass))
            {
                Console.WriteLine("[Email] Credenciales SMTP no configuradas — recibo no enviado.");
                return;
            }

            // Colombia = UTC-5, sin horario de verano. Usamos offset fijo para compatibilidad Linux/Windows.
            var fechaUtc      = fecha.Kind == DateTimeKind.Utc ? fecha : DateTime.SpecifyKind(fecha, DateTimeKind.Utc);
            var fechaColombia = fechaUtc.AddHours(-5);

            var montoFormato = monto.ToString("C0", new System.Globalization.CultureInfo("es-CO"));
            var fechaFormato = fechaColombia.ToString("dd 'de' MMMM 'de' yyyy, hh:mm tt",
                new System.Globalization.CultureInfo("es-CO"));

            var message = new MimeMessage();
            message.From.Add(new MailboxAddress(fromName, gmailUser));
            message.To.Add(MailboxAddress.Parse(destinatario));
            message.Subject = $"Recibo de peaje — {placa}";

            var body = new BodyBuilder
            {
                HtmlBody = $"""
                    <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;">
                      <div style="background:#C2410C;padding:32px;display:flex;align-items:center;">
                        <div style="margin-right:20px;min-width:50px;">
                          <div style="background:#ffffff;width:35px;height:10px;border-radius:5px;margin-bottom:8px;"></div>
                          <div style="background:#ffffff;width:35px;height:10px;border-radius:5px;margin-left:12px;"></div>
                        </div>
                        <div>
                            <h1 style="color:#ffffff;margin:0;font-size:26px;letter-spacing:-0.5px;font-weight:800;">FreeFlow</h1>
                            <p style="color:#FFD6B3;margin:4px 0 0;font-size:12px;text-transform:uppercase;letter-spacing:2px;font-weight:600;">Peaje Inteligente</p>
                        </div>
                      </div>
                      <div style="padding:32px;background:#ffffff;">
                        <p style="color:#374151;font-size:16px;margin-top:0;line-height:1.5;">Hola,<br>Tu paso por el pórtico fue registrado y cobrado exitosamente.</p>
                        <table style="width:100%;border-collapse:collapse;margin:24px 0;">
                          <tr style="border-bottom:1px solid #f3f4f6;">
                            <td style="padding:12px 0;color:#6b7280;font-size:14px;">Vehículo / Placa</td>
                            <td style="padding:12px 0;font-weight:800;font-family:monospace;font-size:18px;text-align:right;color:#C2410C;">{placa}</td>
                          </tr>
                          <tr style="border-bottom:1px solid #f3f4f6;">
                            <td style="padding:12px 0;color:#6b7280;font-size:14px;">Pórtico de detección</td>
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
                          <p style="color:#9a3412;font-size:12px;margin:0;line-height:1.4;">Este es un comprobante oficial de pago generado automáticamente por el sistema FreeFlow. Si tienes dudas, contacta a soporte.</p>
                        </div>
                      </div>
                    </div>
                    """
            };

            message.Body = body.ToMessageBody();

            using var cts  = new CancellationTokenSource(TimeSpan.FromSeconds(15));
            using var smtp = new SmtpClient();
            // Puerto 465 (SSL directo) — más compatible con firewalls de cloud hosting
            await smtp.ConnectAsync("smtp.gmail.com", 465, SecureSocketOptions.SslOnConnect, cts.Token);
            await smtp.AuthenticateAsync(gmailUser, gmailPass, cts.Token);
            await smtp.SendAsync(message, cancellationToken: cts.Token);
            await smtp.DisconnectAsync(true, cts.Token);

            Console.WriteLine($"[Email] Recibo enviado a {destinatario} para placa {placa}");
        }
    }
}

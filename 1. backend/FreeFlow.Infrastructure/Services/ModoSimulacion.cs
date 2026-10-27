using Microsoft.Extensions.Configuration;

namespace FreeFlow.Infrastructure.Services
{
    /// <summary>
    /// Modo de pruebas (Simulacion:Habilitada). Cuando está activo:
    /// - POST /api/cuenta/recargar suma saldo sin cobrar,
    /// - cada cuenta nueva recibe saldo de bienvenida,
    /// - los endpoints de ingesta aceptan tránsitos sin la clave del pórtico.
    /// En producción debe ir en false. Si no está configurado, se asume true para no romper las pruebas actuales.
    /// </summary>
    public static class ModoSimulacion
    {
        public const string Clave = "Simulacion:Habilitada";
        public const decimal SaldoBienvenida = 50000m;

        public static bool EstaHabilitado(IConfiguration config) =>
            !bool.TryParse(config[Clave], out var habilitado) || habilitado;
    }
}

using System.Text.RegularExpressions;
using FreeFlow.Domain.Tarifas;

namespace FreeFlow.Domain.Vehiculos
{
    public enum TipoPlaca
    {
        Particular,
        Moto
    }

    /// <summary>Formatos de placa colombianos aceptados (RN-22).</summary>
    public static class Placa
    {
        private static readonly Regex Particular = new(@"^[A-Z]{3}\d{3}$", RegexOptions.Compiled);
        private static readonly Regex Moto = new(@"^[A-Z]{3}\d{2}[A-Z]$", RegexOptions.Compiled);

        /// <summary>Mayúsculas, sin espacios ni guiones.</summary>
        public static string Normalizar(string? texto) =>
            (texto ?? string.Empty).Trim().ToUpperInvariant().Replace(" ", "").Replace("-", "");

        public static TipoPlaca? Tipo(string placaNormalizada)
        {
            if (Particular.IsMatch(placaNormalizada)) return TipoPlaca.Particular;
            if (Moto.IsMatch(placaNormalizada)) return TipoPlaca.Moto;
            return null;
        }

        public static bool EsValida(string placaNormalizada) => Tipo(placaNormalizada) != null;

        /// <summary>
        /// Valida que la categoría sea coherente con el formato de la placa: una placa de moto
        /// solo puede ser MOTO y la categoría MOTO solo aplica a placas de moto.
        /// Devuelve el mensaje de error o null si es válida.
        /// </summary>
        public static string? ValidarCategoria(string placaNormalizada, string categoria)
        {
            var tipo = Tipo(placaNormalizada);
            if (tipo == null)
                return "Formato de placa inválido. Use ABC123 (particular) o ABC12D (moto).";

            if (!Categorias.EsValida(categoria))
                return $"La categoría '{categoria}' no existe.";

            var esMoto = string.Equals(categoria, Categorias.Moto, StringComparison.OrdinalIgnoreCase);
            if (tipo == TipoPlaca.Moto && !esMoto)
                return "Una placa de moto (ABC12D) solo puede registrarse en la categoría MOTO.";
            if (tipo == TipoPlaca.Particular && esMoto)
                return "La categoría MOTO requiere una placa de moto (ABC12D).";

            return null;
        }
    }
}

namespace FreeFlow.Domain.Infracciones
{
    /// <summary>Máquina de estados de la infracción (RN-28).</summary>
    public static class EstadosInfraccion
    {
        public const string Pendiente = "pendiente";
        public const string Notificada = "notificada";
        public const string ReportadaSimit = "reportada_simit";
        public const string Apelada = "apelada";
        public const string Pagada = "pagada";
        public const string Anulada = "anulada";

        private static readonly Dictionary<string, string[]> Transiciones = new(StringComparer.OrdinalIgnoreCase)
        {
            { Pendiente, new[] { Notificada, Apelada, Pagada, Anulada } },
            { Notificada, new[] { ReportadaSimit, Apelada, Pagada, Anulada } },
            { ReportadaSimit, new[] { Apelada, Pagada, Anulada } },
            // Apelación rechazada → vuelve a pendiente; aceptada → anulada.
            { Apelada, new[] { Pendiente, Pagada, Anulada } },
            { Pagada, Array.Empty<string>() },
            { Anulada, Array.Empty<string>() },
        };

        public static IReadOnlyCollection<string> Todos => Transiciones.Keys;

        public static bool EsValido(string? estado) =>
            !string.IsNullOrWhiteSpace(estado) && Transiciones.ContainsKey(estado.Trim());

        public static IReadOnlyList<string> Siguientes(string actual) =>
            Transiciones.TryGetValue(actual.Trim(), out var destinos) ? destinos : Array.Empty<string>();

        public static bool PuedeTransicionar(string actual, string nuevo) =>
            Siguientes(actual).Contains(nuevo.Trim(), StringComparer.OrdinalIgnoreCase);
    }
}

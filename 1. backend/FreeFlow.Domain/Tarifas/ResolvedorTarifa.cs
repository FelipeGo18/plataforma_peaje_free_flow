namespace FreeFlow.Domain.Tarifas
{
    public sealed record TarifaVigencia(
        string Categoria,
        decimal Valor,
        string? PorticoId,
        DateTime VigenciaDesde,
        DateTime? VigenciaHasta);

    /// <summary>Elige la tarifa aplicable a un tránsito (RN-11, RN-12).</summary>
    public static class ResolvedorTarifa
    {
        /// <summary>
        /// Tarifa vigente en <paramref name="fechaTransito"/> para la categoría y el pórtico.
        /// Prefiere la tarifa del pórtico sobre la general y, entre varias, la de vigencia más reciente.
        /// Las categorías exentas valen 0 sin consultar la tabla.
        /// Devuelve null si no hay tarifa vigente: el tránsito no se cobra con un valor inventado.
        /// </summary>
        public static decimal? Resolver(
            IEnumerable<TarifaVigencia> tarifas,
            string categoria,
            string? porticoId,
            DateTime fechaTransito)
        {
            if (Categorias.EsExenta(categoria)) return 0m;

            var vigentes = tarifas
                .Where(t => string.Equals(t.Categoria, categoria, StringComparison.OrdinalIgnoreCase))
                .Where(t => t.VigenciaDesde <= fechaTransito
                            && (t.VigenciaHasta == null || t.VigenciaHasta >= fechaTransito))
                .ToList();

            var delPortico = vigentes
                .Where(t => !string.IsNullOrWhiteSpace(porticoId)
                            && string.Equals(t.PorticoId, porticoId, StringComparison.OrdinalIgnoreCase))
                .OrderByDescending(t => t.VigenciaDesde)
                .FirstOrDefault();
            if (delPortico != null) return delPortico.Valor;

            var general = vigentes
                .Where(t => string.IsNullOrWhiteSpace(t.PorticoId))
                .OrderByDescending(t => t.VigenciaDesde)
                .FirstOrDefault();
            return general?.Valor;
        }
    }
}

namespace FreeFlow.Core.DTOs.Tarifas
{
    public class TarifaDto
    {
        public string Id { get; set; } = string.Empty;
        public string Categoria { get; set; } = string.Empty;
        public decimal Valor { get; set; }
        public string? PorticoId { get; set; }
        public DateTime VigenciaDesde { get; set; }
        public DateTime? VigenciaHasta { get; set; }
    }

    public class CreateTarifaDto
    {
        public string Categoria { get; set; } = string.Empty;
        public decimal Valor { get; set; }
        public string? PorticoId { get; set; }
        public DateTime VigenciaDesde { get; set; }
        public DateTime? VigenciaHasta { get; set; }
    }
}

namespace FreeFlow.Core.DTOs.Infracciones
{
    public class InfraccionDto
    {
        public string Id { get; set; } = string.Empty;
        public string TransitoId { get; set; } = string.Empty;
        public string Placa { get; set; } = string.Empty;
        public string? ImagenUrl { get; set; }
        public string Estado { get; set; } = string.Empty;
        public DateTime CreadoEn { get; set; }
    }
}

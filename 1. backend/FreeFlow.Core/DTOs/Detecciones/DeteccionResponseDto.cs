namespace FreeFlow.Core.DTOs.Detecciones
{
    public class DeteccionResponseDto
    {
        public string Placa { get; set; } = string.Empty;
        public string CamaraId { get; set; } = string.Empty;
        public decimal? Confianza { get; set; }
        public string? ImagenUrl { get; set; }
        public DateTime Fecha { get; set; }
        public string Message { get; set; } = string.Empty;
    }
}

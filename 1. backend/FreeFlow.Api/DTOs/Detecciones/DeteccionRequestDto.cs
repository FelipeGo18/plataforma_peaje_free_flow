namespace FreeFlow.Api.DTOs.Detecciones
{
    public class DeteccionRequestDto
    {
        public string CamaraId { get; set; } = string.Empty;
        public string Placa     { get; set; } = string.Empty;
        public double? Confianza { get; set; }
        public string? ImagenUrl { get; set; }
    }
}

namespace FreeFlow.Core.DTOs.Transitos
{
    public class TransitoRequestDto
    {
        public string TransitoId { get; set; } = string.Empty;
        public string PorticoId { get; set; } = string.Empty;
        public DateTime Timestamp { get; set; }
        public PlacaDto Placa { get; set; } = new();
        public string? CategoriaVehicular { get; set; }
        public string OrigenDeteccion { get; set; } = "camara";
    }

    public class PlacaDto
    {
        public string Texto { get; set; } = string.Empty;
        public double Confianza { get; set; }
        public string? ImagenUrl { get; set; }
    }
}

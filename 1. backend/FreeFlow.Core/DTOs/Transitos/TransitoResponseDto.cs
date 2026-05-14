namespace FreeFlow.Core.DTOs.Transitos
{
    public class TransitoResponseDto
    {
        public string Id { get; set; } = string.Empty;
        public string TransitoId { get; set; } = string.Empty;
        public string PorticoId { get; set; } = string.Empty;
        public string Placa { get; set; } = string.Empty;
        public string? UserId { get; set; }
        public string Categoria { get; set; } = string.Empty;
        public decimal Monto { get; set; }
        public string Estado { get; set; } = string.Empty;
        public DateTime Timestamp { get; set; }
        public string? ImagenUrl { get; set; }
        public string OrigenDeteccion { get; set; } = "camara";
    }
}

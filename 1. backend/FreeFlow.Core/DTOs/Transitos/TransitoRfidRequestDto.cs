namespace FreeFlow.Core.DTOs.Transitos
{
    public class TransitoRfidRequestDto
    {
        public string RfidTag { get; set; } = string.Empty;
        public string PorticoId { get; set; } = string.Empty;
        public DateTime Timestamp { get; set; }
        public string? CategoriaVehicular { get; set; }
    }
}

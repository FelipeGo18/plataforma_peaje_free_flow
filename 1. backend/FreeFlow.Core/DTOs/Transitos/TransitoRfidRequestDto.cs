namespace FreeFlow.Core.DTOs.Transitos
{
    public class TransitoRfidRequestDto
    {
        /// <summary>UUID generado en el edge (RN-03). Si no llega, el backend genera uno.</summary>
        public string? TransitoId { get; set; }
        public string RfidTag { get; set; } = string.Empty;
        public string PorticoId { get; set; } = string.Empty;
        public DateTime Timestamp { get; set; }
        public string? CategoriaVehicular { get; set; }
    }
}

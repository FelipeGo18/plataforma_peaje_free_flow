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
        /// <summary>Fin del plazo de pago posterior (solo pendientes).</summary>
        public DateTime? VenceEn { get; set; }
        /// <summary>saldo | tarjeta, si ya se cobró.</summary>
        public string? PagadoCon { get; set; }
        public bool CategoriaEstimada { get; set; }
        /// <summary>True si la lectura se descartó por ser el mismo tránsito ya procesado.</summary>
        public bool Duplicado { get; set; }
    }
}

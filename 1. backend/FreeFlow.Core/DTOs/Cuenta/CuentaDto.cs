namespace FreeFlow.Core.DTOs.Cuenta
{
    public class CuentaDto
    {
        public string UserId { get; set; } = string.Empty;
        public decimal Saldo { get; set; }
        public DateTime ActualizadoEn { get; set; }
    }

    public class RecargaDto
    {
        public decimal Monto { get; set; }
    }

    public class MovimientoDto
    {
        public string Id { get; set; } = string.Empty;
        public string Tipo { get; set; } = string.Empty;
        public decimal Monto { get; set; }
        public string Concepto { get; set; } = string.Empty;
        public DateTime Fecha { get; set; }
    }
}

using Supabase.Postgrest.Attributes;
using Supabase.Postgrest.Models;

namespace FreeFlow.Infrastructure.Models.Cuenta
{
    [Table("cuenta")]
    public class CuentaModel : BaseModel
    {
        [PrimaryKey("id", false)]
        public string Id { get; set; } = string.Empty;

        [Column("user_id")]
        public string UserId { get; set; } = string.Empty;

        [Column("saldo")]
        public decimal Saldo { get; set; }

        [Column("actualizado_en")]
        public DateTime ActualizadoEn { get; set; }

        [Column("stripe_customer_id")]
        public string? StripeCustomerId { get; set; }

        [Column("stripe_payment_method_id")]
        public string? StripePaymentMethodId { get; set; }
    }

    [Table("movimientos")]
    public class MovimientoModel : BaseModel
    {
        [PrimaryKey("id", false)]
        public string Id { get; set; } = string.Empty;

        [Column("user_id")]
        public string UserId { get; set; } = string.Empty;

        [Column("tipo")]
        public string Tipo { get; set; } = string.Empty;

        [Column("monto")]
        public decimal Monto { get; set; }

        [Column("concepto")]
        public string Concepto { get; set; } = string.Empty;

        [Column("fecha")]
        public DateTime Fecha { get; set; }
    }
}

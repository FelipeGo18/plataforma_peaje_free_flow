namespace FreeFlow.Domain.Pagos
{
    /// <summary>Montos en pesos colombianos (RN-14).</summary>
    public static class Dinero
    {
        public const string MonedaPasarela = "cop";

        /// <summary>
        /// Convierte pesos a la unidad menor que espera la pasarela (COP es de dos decimales en Stripe):
        /// $20.900 → 2.090.000. Sin conversión de moneda ni montos mínimos inventados.
        /// </summary>
        public static long AUnidadMenor(decimal pesos)
        {
            if (pesos <= 0)
                throw new ArgumentOutOfRangeException(nameof(pesos), "El monto a cobrar debe ser mayor que cero.");
            if (pesos != decimal.Truncate(pesos))
                throw new ArgumentException("Los montos en COP son enteros, sin centavos.", nameof(pesos));

            return (long)(pesos * 100m);
        }

        public static bool EsMontoValido(decimal pesos) => pesos >= 0 && pesos == decimal.Truncate(pesos);
    }
}

using FreeFlow.Domain.Pagos;
using FreeFlow.Domain.Tarifas;

namespace FreeFlow.Domain.Tests
{
    public class CatalogoTests
    {
        [Theory] // RN-07
        [InlineData("MOTO")]
        [InlineData("I")]
        [InlineData("V")]
        [InlineData("IE_ESCOLAR")]
        [InlineData("ie_oficial")]
        public void Categorias_del_catalogo_son_validas(string codigo) => Assert.True(Categorias.EsValida(codigo));

        [Theory]
        [InlineData("VI")]
        [InlineData("VII")]
        [InlineData("Carro")]
        [InlineData("")]
        public void Categorias_fuera_del_catalogo_no_son_validas(string codigo) => Assert.False(Categorias.EsValida(codigo));

        [Theory] // RN-12
        [InlineData("MOTO", true)]
        [InlineData("IE_OFICIAL", true)]
        [InlineData("IE_DIPLOMATICO", true)]
        [InlineData("I", false)]
        [InlineData("IE_ESCOLAR", false)]
        public void Exentas(string codigo, bool exenta) => Assert.Equal(exenta, Categorias.EsExenta(codigo));
    }

    public class ResolvedorTarifaTests
    {
        private static readonly DateTime Enero2026 = new(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        private static readonly DateTime Octubre2026 = new(2026, 10, 27, 12, 0, 0, DateTimeKind.Utc);

        private static TarifaVigencia T(string cat, decimal valor, string? portico = null, DateTime? desde = null, DateTime? hasta = null) =>
            new(cat, valor, portico, desde ?? Enero2026, hasta);

        [Fact] // RN-12
        public void Exenta_vale_cero_aunque_no_haya_tarifa() =>
            Assert.Equal(0m, ResolvedorTarifa.Resolver(Array.Empty<TarifaVigencia>(), Categorias.Moto, "P-1", Octubre2026));

        [Fact] // RN-11: nada de valores por defecto inventados
        public void Sin_tarifa_vigente_devuelve_null() =>
            Assert.Null(ResolvedorTarifa.Resolver(Array.Empty<TarifaVigencia>(), Categorias.I, "P-1", Octubre2026));

        [Fact] // RN-11
        public void La_tarifa_del_portico_prevalece_sobre_la_general()
        {
            var tarifas = new[] { T("I", 20900), T("I", 25000, "P-1") };
            Assert.Equal(25000m, ResolvedorTarifa.Resolver(tarifas, "I", "P-1", Octubre2026));
            Assert.Equal(20900m, ResolvedorTarifa.Resolver(tarifas, "I", "P-2", Octubre2026));
        }

        [Fact] // RN-11: se usa la fecha del tránsito, no la de hoy
        public void Usa_la_tarifa_vigente_en_la_fecha_del_transito()
        {
            var tarifas = new[]
            {
                T("I", 19000, desde: new DateTime(2025, 1, 1), hasta: new DateTime(2025, 12, 31, 23, 59, 59)),
                T("I", 20900)
            };
            Assert.Equal(19000m, ResolvedorTarifa.Resolver(tarifas, "I", "P-1", new DateTime(2025, 12, 31, 22, 0, 0)));
            Assert.Equal(20900m, ResolvedorTarifa.Resolver(tarifas, "I", "P-1", Octubre2026));
        }

        [Fact]
        public void Entre_varias_vigentes_gana_la_mas_reciente()
        {
            var tarifas = new[] { T("II", 24000), T("II", 24400, desde: new DateTime(2026, 6, 1)) };
            Assert.Equal(24400m, ResolvedorTarifa.Resolver(tarifas, "II", null, Octubre2026));
        }

        [Fact]
        public void Tarifa_futura_no_aplica() =>
            Assert.Null(ResolvedorTarifa.Resolver(new[] { T("III", 49000, desde: new DateTime(2027, 1, 1)) }, "III", null, Octubre2026));
    }

    public class DineroTests
    {
        [Theory] // RN-14: COP en unidad menor, sin conversión ni mínimos
        [InlineData(20900, 2090000)]
        [InlineData(67600, 6760000)]
        [InlineData(1, 100)]
        public void Convierte_pesos_a_unidad_menor(decimal pesos, long esperado) =>
            Assert.Equal(esperado, Dinero.AUnidadMenor(pesos));

        [Fact]
        public void No_acepta_cero() => Assert.Throws<ArgumentOutOfRangeException>(() => Dinero.AUnidadMenor(0));

        [Fact]
        public void No_acepta_centavos() => Assert.Throws<ArgumentException>(() => Dinero.AUnidadMenor(20900.5m));
    }
}

using FreeFlow.Domain.Tarifas;
using FreeFlow.Domain.Transitos;

namespace FreeFlow.Domain.Tests
{
    public class DeduplicacionTests
    {
        private static readonly DateTime T0 = new(2026, 10, 27, 18, 30, 0, DateTimeKind.Utc);
        private static readonly TimeSpan Ventana = TimeSpan.FromSeconds(30);

        [Fact] // RN-02
        public void Mismo_vehiculo_dentro_de_la_ventana_es_duplicado() =>
            Assert.True(ReglasTransito.EsDuplicado(T0, T0.AddSeconds(29), Ventana));

        [Fact] // RN-02, RN-05: un evento del buffer offline puede llegar con hora anterior
        public void Lectura_anterior_dentro_de_la_ventana_tambien_es_duplicado() =>
            Assert.True(ReglasTransito.EsDuplicado(T0, T0.AddSeconds(-10), Ventana));

        [Fact]
        public void Fuera_de_la_ventana_es_otro_transito() =>
            Assert.False(ReglasTransito.EsDuplicado(T0, T0.AddSeconds(30), Ventana));

        [Fact] // RN-02: la clave es vehículo + pórtico, nunca solo pórtico
        public void Dos_vehiculos_en_el_mismo_portico_tienen_claves_distintas() =>
            Assert.NotEqual(
                ReglasTransito.ClaveVehiculo("ABC123", "P-1"),
                ReglasTransito.ClaveVehiculo("XYZ789", "P-1"));

        [Fact]
        public void La_clave_no_depende_de_mayusculas_ni_espacios() =>
            Assert.Equal(
                ReglasTransito.ClaveVehiculo("abc123 ", "p-1"),
                ReglasTransito.ClaveVehiculo("ABC123", "P-1"));
    }

    public class PlacaYTagTests
    {
        private static readonly DateTime T0 = new(2026, 10, 28, 18, 0, 0, DateTimeKind.Utc);
        private static readonly TimeSpan Ventana = ReglasTransito.VentanaDeduplicacion;
        private static readonly TimeSpan Espera = ReglasTransito.EsperaPlacaTag;

        private static bool MismoTransito(string origenExistente, DateTime existente, string origenNuevo, DateTime nuevo) =>
            ReglasTransito.EsDuplicado(existente, nuevo,
                ReglasTransito.VentanaEntre(origenExistente, origenNuevo, Ventana, Espera));

        [Fact] // RN-06: el TAG retenido 40 s se une a la placa que leyó la cámara en ese lapso
        public void Tag_que_espero_a_la_placa_se_une_al_transito_de_la_camara() =>
            Assert.True(MismoTransito("camara", T0.AddSeconds(38), "rfid", T0));

        [Fact] // RN-06: la placa llega a la cámara apenas después de que el edge soltó el TAG
        public void Placa_dentro_del_margen_se_une_al_transito_del_tag() =>
            Assert.True(MismoTransito("rfid", T0, "camara", T0.AddSeconds(42)));

        [Fact] // RN-06: pasada la espera, la placa y el TAG son tránsitos distintos
        public void Placa_y_tag_fuera_de_la_espera_son_dos_transitos() =>
            Assert.False(MismoTransito("rfid", T0, "camara", T0.AddSeconds(46)));

        [Fact] // RN-02: dos lecturas de la cámara siguen usando la ventana de 30 s
        public void Dos_lecturas_del_mismo_sensor_usan_la_ventana_normal() =>
            Assert.False(MismoTransito("camara", T0, "camara", T0.AddSeconds(35)));

        [Fact]
        public void Transito_ya_fusionado_comparte_origen_con_ambos_sensores()
        {
            Assert.True(ReglasTransito.ComparteOrigen("camara+rfid", "camara"));
            Assert.True(ReglasTransito.ComparteOrigen("camara+rfid", "rfid"));
            Assert.False(ReglasTransito.ComparteOrigen("camara", "rfid"));
        }
    }

    public class CategoriaParaCobroTests
    {
        [Fact] // RN-09
        public void Vehiculo_registrado_usa_su_categoria_y_no_la_estimada()
        {
            var r = ReglasTransito.CategoriaParaCobro("III", true, "Carro");
            Assert.Equal("III", r.Codigo);
            Assert.False(r.Estimada);
        }

        [Fact] // RN-10
        public void Exenta_sin_verificar_se_cobra_como_categoria_I()
        {
            var r = ReglasTransito.CategoriaParaCobro(Categorias.Moto, false, null);
            Assert.Equal(Categorias.I, r.Codigo);
        }

        [Fact] // RN-10
        public void Exenta_verificada_se_respeta()
        {
            var r = ReglasTransito.CategoriaParaCobro(Categorias.Moto, true, null);
            Assert.Equal(Categorias.Moto, r.Codigo);
        }

        [Theory] // RN-09: el edge todavía manda tipos visuales
        [InlineData("Carro", "I")]
        [InlineData("Bus", "II")]
        [InlineData("Camión", "II")]
        [InlineData("IV", "IV")]
        public void Sin_vehiculo_usa_la_estimacion_normalizada(string estimada, string esperada)
        {
            var r = ReglasTransito.CategoriaParaCobro(null, false, estimada);
            Assert.Equal(esperada, r.Codigo);
            Assert.True(r.Estimada);
        }

        [Fact] // RN-10: la cámara no puede volver exento a un carro sin registrar
        public void Estimacion_exenta_sobre_placa_particular_se_cobra_como_I()
        {
            Assert.Equal(Categorias.I, ReglasTransito.CategoriaParaCobro(null, false, "Moto", "ABC123").Codigo);
            Assert.Equal(Categorias.I, ReglasTransito.CategoriaParaCobro(null, false, "IE_OFICIAL", "ABC123").Codigo);
        }

        [Fact] // RN-22: el formato de placa de moto sí identifica la categoría
        public void Placa_de_moto_sin_registrar_es_MOTO_aunque_la_camara_diga_otra_cosa() =>
            Assert.Equal(Categorias.Moto, ReglasTransito.CategoriaParaCobro(null, false, "Carro", "ABC12D").Codigo);

        [Theory]
        [InlineData(null)]
        [InlineData("Avioneta")]
        [InlineData("VII")] // categoría del esquema viejo, ya no existe
        public void Estimacion_desconocida_cae_en_categoria_I(string? estimada) =>
            Assert.Equal(Categorias.I, ReglasTransito.CategoriaParaCobro(null, false, estimada).Codigo);
    }

    public class PagoPosteriorTests
    {
        [Fact] // RN-18
        public void El_pendiente_vence_72_horas_despues_del_transito()
        {
            var ts = new DateTime(2026, 10, 27, 8, 0, 0, DateTimeKind.Utc);
            Assert.Equal(ts.AddHours(72), ReglasTransito.VenceEn(ts, ReglasTransito.PlazoPagoPosterior));
        }

        [Theory]
        [InlineData("E28011700000020F1A2B3C4D", "RFID1A2B3C4D")]
        [InlineData("abc", "RFIDABC")] // EPC corto no hace caer el proceso
        public void Tag_sin_vehiculo_genera_identificador_estable(string tag, string esperado) =>
            Assert.Equal(esperado, ReglasTransito.PlacaDesdeTag(tag));
    }
}

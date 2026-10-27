using FreeFlow.Domain.Infracciones;
using FreeFlow.Domain.Seguridad;
using FreeFlow.Domain.Vehiculos;

namespace FreeFlow.Domain.Tests
{
    public class PlacaTests
    {
        [Theory] // RN-22
        [InlineData("ABC123", TipoPlaca.Particular)]
        [InlineData("ABC12D", TipoPlaca.Moto)]
        public void Formatos_validos(string placa, TipoPlaca tipo) => Assert.Equal(tipo, Placa.Tipo(placa));

        [Theory]
        [InlineData("AB1234")]
        [InlineData("ABCD12")]
        [InlineData("ABC1234")]
        [InlineData("")]
        public void Formatos_invalidos(string placa) => Assert.False(Placa.EsValida(placa));

        [Theory]
        [InlineData(" abc-123 ", "ABC123")]
        [InlineData("abc 12d", "ABC12D")]
        public void Normaliza_mayusculas_espacios_y_guiones(string entrada, string esperada) =>
            Assert.Equal(esperada, Placa.Normalizar(entrada));

        [Fact] // RN-10: un carro no se puede registrar como moto
        public void Placa_particular_no_puede_ser_MOTO() =>
            Assert.NotNull(Placa.ValidarCategoria("ABC123", "MOTO"));

        [Fact]
        public void Placa_de_moto_solo_puede_ser_MOTO() =>
            Assert.NotNull(Placa.ValidarCategoria("ABC12D", "I"));

        [Theory]
        [InlineData("ABC123", "I")]
        [InlineData("ABC123", "IE_OFICIAL")]
        [InlineData("ABC12D", "MOTO")]
        public void Combinaciones_validas(string placa, string categoria) =>
            Assert.Null(Placa.ValidarCategoria(placa, categoria));

        [Fact]
        public void Categoria_inexistente_es_error() =>
            Assert.NotNull(Placa.ValidarCategoria("ABC123", "VII"));
    }

    public class EstadosInfraccionTests
    {
        [Theory] // RN-28
        [InlineData("pendiente", "notificada")]
        [InlineData("pendiente", "apelada")]
        [InlineData("notificada", "reportada_simit")]
        [InlineData("apelada", "pendiente")]
        [InlineData("apelada", "anulada")]
        [InlineData("reportada_simit", "pagada")]
        public void Transiciones_permitidas(string desde, string hacia) =>
            Assert.True(EstadosInfraccion.PuedeTransicionar(desde, hacia));

        [Theory]
        [InlineData("pagada", "pendiente")]
        [InlineData("anulada", "pendiente")]
        [InlineData("reportada_simit", "notificada")]
        [InlineData("pendiente", "inventado")]
        public void Transiciones_prohibidas(string desde, string hacia) =>
            Assert.False(EstadosInfraccion.PuedeTransicionar(desde, hacia));
    }

    public class RolesTests
    {
        [Theory] // RN-30, RN-32
        [InlineData("operador", true)]
        [InlineData("SYSADMIN", true)]
        [InlineData("autoridad", true)]
        [InlineData("cliente", false)]
        [InlineData(null, false)]
        public void Staff(string? rol, bool esStaff) => Assert.Equal(esStaff, Roles.Pertenece(rol, Roles.Staff));

        [Theory] // RN-13
        [InlineData("SUPERVISOR", true)]
        [InlineData("ADMIN", true)]
        [InlineData("OPERADOR", false)]
        [InlineData("CLIENTE", false)]
        public void Gestion_de_tarifas(string rol, bool permitido) =>
            Assert.Equal(permitido, Roles.Pertenece(rol, Roles.GestionTarifas));

        [Fact] // RN-31
        public void El_autorregistro_es_cliente() => Assert.Equal(Roles.Cliente, Roles.PorDefecto);
    }
}

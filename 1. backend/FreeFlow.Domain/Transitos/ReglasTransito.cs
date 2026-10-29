using FreeFlow.Domain.Tarifas;
using FreeFlow.Domain.Vehiculos;

namespace FreeFlow.Domain.Transitos
{
    /// <summary>Estados persistidos de un tránsito (reglas_de_negocio.md §2).</summary>
    public static class EstadosTransito
    {
        public const string Cobrado = "cobrado";
        public const string Exento = "exento";
        public const string Pendiente = "pendiente";
        public const string Infraccion = "infraccion";
        public const string Revertido = "revertido";
    }

    public static class MediosPago
    {
        public const string Saldo = "saldo";
        public const string Tarjeta = "tarjeta";
    }

    public sealed record CategoriaACobrar(string Codigo, bool Estimada);

    public static class ReglasTransito
    {
        public static readonly TimeSpan VentanaDeduplicacion = TimeSpan.FromSeconds(30);
        public static readonly TimeSpan PlazoPagoPosterior = TimeSpan.FromHours(72);

        /// <summary>
        /// Placa y TAG del mismo vehículo se unen si sus lecturas difieren menos que esto (RN-06):
        /// los 40 s que el edge retiene el TAG esperando la placa + 5 s de margen.
        /// </summary>
        public static readonly TimeSpan EsperaPlacaTag = TimeSpan.FromSeconds(45);

        /// <summary>
        /// Dos lecturas del mismo vehículo en el mismo pórtico son el mismo tránsito si están
        /// dentro de la ventana, en cualquier orden de llegada (RN-02).
        /// </summary>
        public static bool EsDuplicado(DateTime anterior, DateTime nuevo, TimeSpan ventana) =>
            (nuevo - anterior).Duration() < ventana;

        /// <summary>¿El tránsito existente ya incluye una lectura de este sensor? ("camara+rfid" incluye ambos).</summary>
        public static bool ComparteOrigen(string? origenExistente, string origenNuevo) =>
            (origenExistente ?? "camara").Split('+').Contains(origenNuevo, StringComparer.OrdinalIgnoreCase);

        /// <summary>
        /// Ventana para decidir si una lectura es el mismo tránsito que uno existente:
        /// mismo sensor → ventana de RN-02; placa y TAG → la espera de RN-06 (nunca menor que la ventana).
        /// </summary>
        public static TimeSpan VentanaEntre(string? origenExistente, string origenNuevo, TimeSpan ventana, TimeSpan esperaPlacaTag) =>
            ComparteOrigen(origenExistente, origenNuevo) || esperaPlacaTag < ventana ? ventana : esperaPlacaTag;

        /// <summary>Clave de deduplicación: siempre por vehículo + pórtico, nunca solo por pórtico.</summary>
        public static string ClaveVehiculo(string identificadorVehiculo, string porticoId) =>
            $"{identificadorVehiculo.Trim().ToUpperInvariant()}|{porticoId.Trim().ToUpperInvariant()}";

        /// <summary>Fecha límite para el pago posterior (RN-18).</summary>
        public static DateTime VenceEn(DateTime timestampTransito, TimeSpan plazo) => timestampTransito.Add(plazo);

        /// <summary>
        /// Categoría con la que se cobra (RN-09, RN-10):
        /// - vehículo registrado: su categoría, salvo exentas sin verificar, que se cobran como I;
        /// - sin vehículo: una placa de moto (ABC12D) es MOTO; si no, la estimación de la cámara,
        ///   pero una estimación exenta no se acepta (nadie la verificó) y se cobra como I.
        /// </summary>
        public static CategoriaACobrar CategoriaParaCobro(
            string? categoriaVehiculo,
            bool categoriaVerificada,
            string? categoriaEstimada,
            string? placa = null)
        {
            var registrada = Categorias.Normalizar(categoriaVehiculo);
            if (registrada != null)
            {
                if (Categorias.RequiereVerificacion(registrada) && !categoriaVerificada)
                    return new CategoriaACobrar(Categorias.PorDefecto, false);
                return new CategoriaACobrar(registrada, false);
            }

            if (placa != null && Placa.Tipo(Placa.Normalizar(placa)) == TipoPlaca.Moto)
                return new CategoriaACobrar(Categorias.Moto, true);

            var estimada = Categorias.Normalizar(categoriaEstimada);
            if (estimada == null || Categorias.EsExenta(estimada))
                return new CategoriaACobrar(Categorias.PorDefecto, true);

            return new CategoriaACobrar(estimada, true);
        }

        /// <summary>
        /// Identificador que ocupa el lugar de la placa cuando un TAG no tiene vehículo asociado:
        /// "RFID" + últimos 8 caracteres del EPC. Tolera EPC cortos y no lleva guiones,
        /// para que no cambie al normalizar placas.
        /// </summary>
        public static string PlacaDesdeTag(string rfidTag)
        {
            var tag = rfidTag.Trim().ToUpperInvariant();
            return "RFID" + (tag.Length > 8 ? tag[^8..] : tag);
        }
    }
}

namespace FreeFlow.Domain.Tarifas
{
    public sealed record CategoriaInfo(string Codigo, string Nombre, bool Exenta);

    /// <summary>
    /// Catálogo único de categorías tarifarias (RN-07). Clasificación ANI:
    /// MOTO exenta, I a V por llanta trasera y número de ejes, y especiales IE_*.
    /// </summary>
    public static class Categorias
    {
        public const string Moto = "MOTO";
        public const string I = "I";
        public const string II = "II";
        public const string III = "III";
        public const string IV = "IV";
        public const string V = "V";
        public const string IeGrua = "IE_GRUA";
        public const string IeRemolque = "IE_REMOLQUE";
        public const string IeCargaPesada = "IE_CARGA_PESADA";
        public const string IeExtraDim = "IE_EXTRA_DIM";
        public const string IeRutaEsp = "IE_RUTA_ESP";
        public const string IeEscolar = "IE_ESCOLAR";
        public const string IeOficial = "IE_OFICIAL";
        public const string IeDiplomatico = "IE_DIPLOMATICO";

        /// <summary>Categoría que se cobra cuando no hay otra información confiable.</summary>
        public const string PorDefecto = I;

        public static IReadOnlyList<CategoriaInfo> Catalogo { get; } = new List<CategoriaInfo>
        {
            new(Moto, "Motocicletas", true),
            new(I, "Eje trasero de llanta sencilla", false),
            new(II, "Eje trasero de llanta doble (buses, busetas, camiones 2 ejes)", false),
            new(III, "Camiones de 3 y 4 ejes", false),
            new(IV, "Camiones de 5 ejes", false),
            new(V, "Camiones de 6 o más ejes", false),
            new(IeGrua, "Eje adicional (grúa o remolque auxiliar)", false),
            new(IeRemolque, "Remolque adicional", false),
            new(IeCargaPesada, "Carga pesada con permiso ANI", false),
            new(IeExtraDim, "Carga extradimensionada", false),
            new(IeRutaEsp, "Tarifa diferencial por ruta", false),
            new(IeEscolar, "Transporte escolar", false),
            new(IeOficial, "Vehículo oficial", true),
            new(IeDiplomatico, "Vehículo diplomático", true),
        };

        private static readonly Dictionary<string, CategoriaInfo> PorCodigo =
            Catalogo.ToDictionary(c => c.Codigo, StringComparer.OrdinalIgnoreCase);

        // Tipos visuales que envía la cámara (Jetson) → categoría tarifaria estimada (RN-09).
        private static readonly Dictionary<string, string> TipoVisual = new(StringComparer.OrdinalIgnoreCase)
        {
            { "CARRO", I }, { "CAR", I }, { "TAXI", I }, { "VEHICULO", I }, { "VEHÍCULO", I },
            { "BUS", II }, { "CAMION", II }, { "CAMIÓN", II }, { "TRUCK", II },
            { "MOTOCICLETA", Moto }, { "MOTORCYCLE", Moto }, { "BICICLETA", Moto },
        };

        public static bool EsValida(string? codigo) =>
            !string.IsNullOrWhiteSpace(codigo) && PorCodigo.ContainsKey(codigo.Trim());

        /// <summary>Tarifa $0 por ley (RN-12): motos, oficiales y diplomáticos.</summary>
        public static bool EsExenta(string? codigo) =>
            !string.IsNullOrWhiteSpace(codigo)
            && PorCodigo.TryGetValue(codigo.Trim(), out var info)
            && info.Exenta;

        /// <summary>Las categorías exentas las debe confirmar el staff antes de aplicarse (RN-10).</summary>
        public static bool RequiereVerificacion(string? codigo) => EsExenta(codigo);

        /// <summary>
        /// Devuelve el código canónico (mayúsculas) de una categoría o de un tipo visual de la cámara.
        /// Null si el valor no se reconoce.
        /// </summary>
        public static string? Normalizar(string? valor)
        {
            if (string.IsNullOrWhiteSpace(valor)) return null;
            var limpio = valor.Trim();

            if (PorCodigo.TryGetValue(limpio, out var info)) return info.Codigo;
            if (TipoVisual.TryGetValue(limpio, out var estimada)) return estimada;
            return null;
        }
    }
}

namespace FreeFlow.Core.DTOs.Vehiculos
{
    public class VehiculoDto
    {
        public string Id { get; set; } = string.Empty;
        public string Placa { get; set; } = string.Empty;
        public string Marca { get; set; } = string.Empty;
        public string Modelo { get; set; } = string.Empty;
        public int Anio { get; set; }
        public string Categoria { get; set; } = "I";
        public string? RfidTag { get; set; }
        public bool Activo { get; set; }
        public DateTime CreadoEn { get; set; }
    }
}

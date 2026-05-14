namespace FreeFlow.Core.DTOs.Vehiculos
{
    public class CreateVehiculoDto
    {
        public string Placa { get; set; } = string.Empty;
        public string Marca { get; set; } = string.Empty;
        public string Modelo { get; set; } = string.Empty;
        public int Anio { get; set; }
        public string Categoria { get; set; } = "I";
        public string? RfidTag { get; set; }
    }
}

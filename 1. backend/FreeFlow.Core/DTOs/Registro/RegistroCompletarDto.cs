namespace FreeFlow.Core.DTOs.Registro
{
    public class RegistroCompletarDto
    {
        public string TipoPersona { get; set; } = "natural";
        public string Nombre { get; set; } = string.Empty;
        public string Documento { get; set; } = string.Empty;
        public string Telefono { get; set; } = string.Empty;
        public List<VehiculoRegistroDto> Vehiculos { get; set; } = new();
    }

    public class VehiculoRegistroDto
    {
        public string Placa { get; set; } = string.Empty;
        public string Marca { get; set; } = string.Empty;
        public string Modelo { get; set; } = string.Empty;
        public int Anio { get; set; }
        public string Categoria { get; set; } = "I";
    }
}

namespace FreeFlow.Core.Interfaces
{
    public interface IEmailService
    {
        Task EnviarReciboPeajeAsync(string destinatario, string placa, string portico, decimal monto, DateTime fecha);
    }
}

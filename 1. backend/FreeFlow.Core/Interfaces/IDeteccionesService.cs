using FreeFlow.Core.DTOs.Detecciones;

namespace FreeFlow.Core.Interfaces
{
    public interface IDeteccionesService
    {
        Task<DeteccionResponseDto> RegistrarDeteccionAsync(DeteccionRequestDto dto);
    }
}

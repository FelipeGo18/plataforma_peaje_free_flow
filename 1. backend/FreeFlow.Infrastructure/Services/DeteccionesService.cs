using FreeFlow.Core.DTOs.Detecciones;
using FreeFlow.Core.Interfaces;
using Supabase;

namespace FreeFlow.Infrastructure.Services
{
    public class DeteccionesService : IDeteccionesService
    {
        private readonly Client _supabaseClient;

        public DeteccionesService(Client supabaseClient)
        {
            _supabaseClient = supabaseClient;
        }

        public async Task<DeteccionResponseDto> RegistrarDeteccionAsync(DeteccionRequestDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Placa) || string.IsNullOrWhiteSpace(dto.CamaraId))
                throw new ArgumentException("camaraId y placa son requeridos.");

            var placa = dto.Placa.Trim().ToUpperInvariant();

            var model = new Models.Detecciones.DeteccionModel
            {
                CamaraId = dto.CamaraId,
                Placa = placa,
                Confianza = dto.Confianza.HasValue ? (decimal)dto.Confianza.Value : null,
                ImagenUrl = dto.ImagenUrl,
                FrameTs = DateTime.UtcNow
            };

            var response = await _supabaseClient
                .From<Models.Detecciones.DeteccionModel>()
                .Insert(model);

            var inserted = response?.Models?.FirstOrDefault();

            return new DeteccionResponseDto
            {
                Placa = placa,
                CamaraId = dto.CamaraId,
                Confianza = model.Confianza,
                ImagenUrl = model.ImagenUrl,
                Fecha = model.FrameTs,
                Message = "Detección registrada."
            };
        }
    }
}

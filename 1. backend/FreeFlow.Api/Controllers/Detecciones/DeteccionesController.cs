using Microsoft.AspNetCore.Mvc;
using Supabase;
using FreeFlow.Api.DTOs.Detecciones;

namespace FreeFlow.Api.Controllers.Detecciones
{
    [ApiController]
    [Route("api/[controller]")]
    public class DeteccionesController : ControllerBase
    {
        private readonly Client _supabase;

        public DeteccionesController(Client supabase)
        {
            _supabase = supabase;
        }

        /// <summary>
        /// Recibe una detección de placa desde la Jetson y la guarda en Supabase.
        /// La tabla tiene Realtime activado, así el frontend la recibe al instante.
        /// </summary>
        [HttpPost]
        public async Task<IActionResult> RegistrarDeteccion([FromBody] DeteccionRequestDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Placa) || string.IsNullOrWhiteSpace(dto.CamaraId))
                return BadRequest(new { message = "camaraId y placa son requeridos." });

            try
            {
                // Normalizar placa: mayúsculas, sin espacios
                var placa = dto.Placa.Trim().ToUpperInvariant();

                // Insertar en Supabase vía REST usando la Admin Key (service_role)
                var response = await _supabase
                    .From<DeteccionModel>()
                    .Insert(new DeteccionModel
                    {
                        CamaraId  = dto.CamaraId,
                        Placa     = placa,
                        Confianza = dto.Confianza.HasValue ? (decimal)dto.Confianza.Value : (decimal?)null,
                        ImagenUrl = dto.ImagenUrl,
                        FrameTs   = DateTime.UtcNow,
                    });

                return Ok(new { message = "Detección registrada.", placa });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error al guardar detección: " + ex.Message });
            }
        }
    }

    // Modelo mapeado a la tabla Supabase
    [Supabase.Postgrest.Attributes.Table("detecciones")]
    public class DeteccionModel : Supabase.Postgrest.Models.BaseModel
    {
        [Supabase.Postgrest.Attributes.Column("camara_id")]
        public string CamaraId { get; set; } = string.Empty;

        [Supabase.Postgrest.Attributes.Column("placa")]
        public string Placa { get; set; } = string.Empty;

        [Supabase.Postgrest.Attributes.Column("confianza")]
        public decimal? Confianza { get; set; }

        [Supabase.Postgrest.Attributes.Column("frame_ts")]
        public DateTime FrameTs { get; set; }

        [Supabase.Postgrest.Attributes.Column("imagen_url")]
        public string? ImagenUrl { get; set; }
    }
}

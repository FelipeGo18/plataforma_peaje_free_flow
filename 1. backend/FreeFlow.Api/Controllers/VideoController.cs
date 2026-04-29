using Microsoft.AspNetCore.Mvc;

namespace FreeFlow.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class VideoController : ControllerBase
    {
        private readonly IConfiguration _configuration;

        public VideoController(IConfiguration configuration)
        {
            _configuration = configuration;
        }

        [HttpGet("streams")]
        public IActionResult GetStreams()
        {
            var mediaMtxUrl = _configuration["MediaMTX:Url"] ?? "http://localhost:8888";
            
            var streams = new[]
            {
                new
                {
                    id = "camara1",
                    name = "Cámara 1 - Pórtico Norte",
                    description = "Cámara principal del pórtico norte",
                    webrtcUrl = $"{mediaMtxUrl}/camara1",
                    rtspUrl = $"rtsp://localhost:8554/camara1",
                    status = "active"
                }
            };

            return Ok(streams);
        }

        [HttpGet("stream/{id}")]
        public IActionResult GetStream(string id)
        {
            var mediaMtxUrl = _configuration["MediaMTX:Url"] ?? "http://localhost:8888";
            
            var stream = new
            {
                id = id,
                webrtcUrl = $"{mediaMtxUrl}/{id}",
                rtspUrl = $"rtsp://localhost:8554/{id}"
            };

            return Ok(stream);
        }
    }
}

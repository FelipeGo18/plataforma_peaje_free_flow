using FreeFlow.Api.Seguridad;
using FreeFlow.Domain.Video;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Net.Http.Json;

namespace FreeFlow.Api.Controllers.video
{
    // Video del pórtico (proxy HLS de MediaMTX y lista de streams): solo para el staff (RN-32, RN-35).
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Policy = Politicas.Staff)]
    public class VideoController : ControllerBase
    {
        private readonly IConfiguration _configuration;
        private readonly HttpClient _httpClient;

        public VideoController(IConfiguration configuration, IHttpClientFactory httpClientFactory)
        {
            _configuration = configuration;
            _httpClient = httpClientFactory.CreateClient("MediaMTX");
        }

        [HttpGet("streams")]
        public async Task<IActionResult> GetStreams()
        {
            var mediaMtxUrl = _configuration["MediaMTX:Url"] ?? "http://localhost:8888";
            var mediaMtxApiUrl = _configuration["MediaMTX:ApiUrl"] ?? "http://localhost:8889";
            var streamsList = new List<object>();
            bool isOnline = false;

            try
            {
                var response = await _httpClient.GetAsync($"{mediaMtxApiUrl}/v3/paths/list");
                if (response.IsSuccessStatusCode)
                {
                    var data = await response.Content.ReadFromJsonAsync<MediaMtxPathsResponse>();
                    if (data?.items != null)
                    {
                        foreach (var item in data.items)
                        {
                            streamsList.Add(new
                            {
                                id = item.name,
                                name = $"Cámara {item.name}",
                                description = $"Stream activo en {item.name}",
                                webrtcUrl = $"{mediaMtxUrl}/{item.name}",
                                hlsUrl = $"{mediaMtxUrl}/{item.name}/index.m3u8",
                                rtspUrl = $"rtsp://{_configuration["MediaMTX:Host"] ?? "localhost"}:8554/{item.name}",
                                status = item.ready == true ? "active" : "inactive",
                                viewers = item.readyReaders ?? 0
                            });
                        }
                        isOnline = true;
                    }
                }
            }
            catch
            {
                // MediaMTX API no disponible, devolver config estática
            }

            if (!isOnline)
            {
                streamsList.Add(new
                {
                    id = "camara1",
                    name = "Cámara 1 - Pórtico Norte",
                    description = "Cámara principal del pórtico norte",
                    webrtcUrl = $"{mediaMtxUrl}/camara1",
                    hlsUrl = $"{mediaMtxUrl}/camara1/index.m3u8",
                    rtspUrl = $"rtsp://{_configuration["MediaMTX:Host"] ?? "localhost"}:8554/camara1",
                    status = "unknown",
                    viewers = 0
                });
            }

            return Ok(streamsList);
        }

        [HttpGet("hls/{id}/{file}")]
        public async Task ProxyHls(string id, string file)
        {
            // id y file van a la URL de MediaMTX: solo un stream y un archivo HLS (RutaHls).
            if (!RutaHls.EsStreamValido(id) || !RutaHls.EsArchivoValido(file))
            {
                Response.StatusCode = StatusCodes.Status400BadRequest;
                return;
            }

            var mediaMtxUrl = _configuration["MediaMTX:Url"] ?? "http://localhost:8888";
            var url = $"{mediaMtxUrl}/{id}/{file}";
            try
            {
                var response = await _httpClient.GetAsync(url, HttpCompletionOption.ResponseHeadersRead);
                var contentType = response.Content.Headers.ContentType?.ToString() ?? "application/octet-stream";
                Response.Headers["Access-Control-Allow-Origin"] = "*";
                Response.Headers["Cache-Control"] = "no-cache";
                Response.ContentType = contentType;
                Response.StatusCode = (int)response.StatusCode;
                await response.Content.CopyToAsync(Response.Body);
            }
            catch
            {
                Response.StatusCode = 404;
            }
        }

        [HttpGet("stream/{id}")]
        public async Task<IActionResult> GetStream(string id)
        {
            if (!RutaHls.EsStreamValido(id))
                return BadRequest(new { message = "Nombre de stream inválido." });

            var mediaMtxUrl = _configuration["MediaMTX:Url"] ?? "http://localhost:8888";
            var mediaMtxApiUrl = _configuration["MediaMTX:ApiUrl"] ?? "http://localhost:8889";
            
            try
            {
                var response = await _httpClient.GetAsync($"{mediaMtxApiUrl}/v3/paths/get/{id}");
                if (response.IsSuccessStatusCode)
                {
                    var data = await response.Content.ReadFromJsonAsync<MediaMtxPathItem>();
                    if (data != null)
                    {
                        return Ok(new
                        {
                            id = id,
                            webrtcUrl = $"{mediaMtxUrl}/{id}",
                            hlsUrl = $"{mediaMtxUrl}/{id}/index.m3u8",
                            rtspUrl = $"rtsp://{_configuration["MediaMTX:Host"] ?? "localhost"}:8554/{id}",
                            status = data.ready == true ? "active" : "inactive",
                            viewers = data.readyReaders ?? 0
                        });
                    }
                }
            }
            catch
            {
                // Fallback
            }

            return Ok(new
            {
                id = id,
                webrtcUrl = $"{mediaMtxUrl}/{id}",
                hlsUrl = $"{mediaMtxUrl}/{id}/index.m3u8",
                rtspUrl = $"rtsp://{_configuration["MediaMTX:Host"] ?? "localhost"}:8554/{id}",
                status = "unknown",
                viewers = 0
            });
        }
    }

    public class MediaMtxPathsResponse
    {
        public List<MediaMtxPathItem>? items { get; set; }
        public int? itemCount { get; set; }
    }

    public class MediaMtxPathItem
    {
        public string? name { get; set; }
        public bool? ready { get; set; }
        public int? readyReaders { get; set; }
    }
}

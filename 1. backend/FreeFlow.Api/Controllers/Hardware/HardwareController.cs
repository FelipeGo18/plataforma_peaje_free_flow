using FreeFlow.Api.Seguridad;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Net.Http.Json;
using System.Net.Sockets;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace FreeFlow.Api.Controllers.Hardware
{
    // Estado de la cámara, la antena RFID y la Jetson, con sus direcciones internas: solo para el staff (RN-32).
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Policy = Politicas.Staff)]
    public class HardwareController : ControllerBase
    {
        private readonly IConfiguration _config;
        private readonly HttpClient     _mtxClient;
        private readonly HttpClient     _jetsonClient;

        public HardwareController(IConfiguration config, IHttpClientFactory httpClientFactory)
        {
            _config       = config;
            _mtxClient    = httpClientFactory.CreateClient("MediaMTX");
            _jetsonClient = httpClientFactory.CreateClient("Jetson");
        }

        // ── GET /api/hardware/status ──────────────────────────────────────────
        // Devuelve estado básico (compatible con monitoreo-vivo)
        [HttpGet("status")]
        public async Task<IActionResult> GetStatus()
        {
            var camTask  = CheckCameraAsync();
            var rfidTask = CheckRfidAsync();
            await Task.WhenAll(camTask, rfidTask);

            return Ok(new
            {
                timestamp  = DateTime.UtcNow,
                components = new[] { camTask.Result, rfidTask.Result }
            });
        }

        // ── GET /api/hardware/detail ──────────────────────────────────────────
        // Devuelve métricas completas para el panel de Hardware
        [HttpGet("detail")]
        public async Task<IActionResult> GetDetail()
        {
            var camTask    = GetCameraDetailAsync();
            var rfidTask   = GetRfidDetailAsync();
            var jetsonTask = GetJetsonDetailAsync();
            await Task.WhenAll(camTask, rfidTask, jetsonTask);

            return Ok(new
            {
                timestamp = DateTime.UtcNow,
                camera    = camTask.Result,
                rfid      = rfidTask.Result,
                jetson    = jetsonTask.Result,
            });
        }

        // ═════════════════════════════════════════════════════════════════════
        // CAMERA
        // ═════════════════════════════════════════════════════════════════════

        private async Task<object> CheckCameraAsync()
        {
            var hlsBase = _config["MediaMTX:Url"]    ?? "http://localhost:8888";
            var apiUrl  = _config["MediaMTX:ApiUrl"] ?? "http://localhost:8889";
            var start   = DateTime.UtcNow;

            try
            {
                var res     = await _mtxClient.GetAsync($"{hlsBase}/camara1/index.m3u8");
                var latency = (int)(DateTime.UtcNow - start).TotalMilliseconds;
                if (res.IsSuccessStatusCode)
                    return new { id = "camara", label = "Cámara IP", status = "online", endpoint = hlsBase, latencyMs = latency, detail = "Stream HLS activo" };
            }
            catch { }

            try
            {
                var res     = await _mtxClient.GetAsync($"{apiUrl}/v3/paths/get/camara1");
                var latency = (int)(DateTime.UtcNow - start).TotalMilliseconds;
                if (res.IsSuccessStatusCode)
                {
                    var data = await res.Content.ReadFromJsonAsync<MtxPath>();
                    return new { id = "camara", label = "Cámara IP", status = data?.ready == true ? "online" : "idle", endpoint = hlsBase, latencyMs = latency, detail = data?.ready == true ? "Stream activo" : "Sin stream entrante" };
                }
            }
            catch { }

            return new { id = "camara", label = "Cámara IP", status = "offline", endpoint = hlsBase, latencyMs = -1, detail = "MediaMTX no responde" };
        }

        private async Task<object> GetCameraDetailAsync()
        {
            var hlsBase = _config["MediaMTX:Url"]    ?? "http://localhost:8888";
            var apiUrl  = _config["MediaMTX:ApiUrl"] ?? "http://localhost:8889";
            var start   = DateTime.UtcNow;

            // Verificar HLS
            bool hlsOk = false;
            int  hlsMs = -1;
            try
            {
                var res = await _mtxClient.GetAsync($"{hlsBase}/camara1/index.m3u8");
                hlsMs   = (int)(DateTime.UtcNow - start).TotalMilliseconds;
                hlsOk   = res.IsSuccessStatusCode;
            }
            catch { }

            // Consultar API de MediaMTX para métricas del path
            MtxPath?  pathInfo = null;
            MtxPathList? allPaths = null;
            try
            {
                var res = await _mtxClient.GetAsync($"{apiUrl}/v3/paths/get/camara1");
                if (res.IsSuccessStatusCode)
                    pathInfo = await res.Content.ReadFromJsonAsync<MtxPath>(new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
            }
            catch { }

            // Contar viewers HLS activos
            int hlsViewers = 0;
            try
            {
                var res = await _mtxClient.GetAsync($"{apiUrl}/v3/hlssessions/list");
                if (res.IsSuccessStatusCode)
                {
                    var sessions = await res.Content.ReadFromJsonAsync<MtxSessionList>(new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
                    hlsViewers = sessions?.Items?.Count ?? 0;
                }
            }
            catch { }

            var status = hlsOk ? "online" : (pathInfo?.ready == true ? "idle" : "offline");

            return new
            {
                status,
                hlsUrl          = $"{hlsBase}/camara1/index.m3u8",
                rtspUrl         = $"rtsp://{(_config["MediaMTX:Url"] ?? "localhost").Replace("http://", "").Split(':')[0]}:8554/camara1",
                latencyMs       = hlsMs,
                hlsViewers,
                streamReady     = pathInfo?.ready ?? false,
                readyReaders    = pathInfo?.readyReaders ?? 0,
                totalReaders    = pathInfo?.totalReaders ?? 0,
                bytesReceived   = pathInfo?.bytesReceived ?? 0,
                bytesSent       = pathInfo?.bytesSent ?? 0,
                sourceType      = pathInfo?.source?.type ?? "—",
                createdAt       = pathInfo?.createdAt,
                segmentDuration = "1s",
                hlsSegments     = 7,
            };
        }

        // ═════════════════════════════════════════════════════════════════════
        // RFID
        // ═════════════════════════════════════════════════════════════════════

        private async Task<object> CheckRfidAsync()
        {
            var ip    = _config["RfidAntena:Ip"]   ?? "192.168.1.26";
            var port  = int.Parse(_config["RfidAntena:Port"] ?? "49152");
            var start = DateTime.UtcNow;

            try
            {
                using var tcp       = new TcpClient();
                var connectTask     = tcp.ConnectAsync(ip, port);
                var timeoutTask     = Task.Delay(1500);
                var done            = await Task.WhenAny(connectTask, timeoutTask);
                var latency         = (int)(DateTime.UtcNow - start).TotalMilliseconds;

                if (done == connectTask && tcp.Connected)
                    return new { id = "rfid", label = "Lector RFID", status = "online",  endpoint = $"{ip}:{port}", latencyMs = latency, detail = "Conexión TCP activa" };

                return new { id = "rfid", label = "Lector RFID", status = "idle",    endpoint = $"{ip}:{port}", latencyMs = latency, detail = "Timeout de conexión" };
            }
            catch (Exception ex)
            {
                return new { id = "rfid", label = "Lector RFID", status = "offline", endpoint = $"{ip}:{port}", latencyMs = -1, detail = ex.Message.Length > 60 ? ex.Message[..60] : ex.Message };
            }
        }

        private async Task<object> GetRfidDetailAsync()
        {
            var ip    = _config["RfidAntena:Ip"]   ?? "192.168.1.26";
            var port  = int.Parse(_config["RfidAntena:Port"] ?? "49152");
            var portId = _config["RfidAntena:PorticoId"] ?? "portico-norte-1";
            var cooldown = int.Parse(_config["RfidAntena:CooldownSegundos"] ?? "30");
            var start = DateTime.UtcNow;

            // TCP ping
            string status  = "offline";
            int    latency = -1;
            string detail  = "Sin conexión";

            try
            {
                using var tcp   = new TcpClient();
                var ct          = tcp.ConnectAsync(ip, port);
                var tt          = Task.Delay(1500);
                var done        = await Task.WhenAny(ct, tt);
                latency         = (int)(DateTime.UtcNow - start).TotalMilliseconds;

                if (done == ct && tcp.Connected) { status = "online"; detail = "Conexión TCP activa"; }
                else                             { status = "idle";   detail = "Timeout de conexión"; }
            }
            catch (Exception ex)
            {
                detail = ex.Message.Length > 80 ? ex.Message[..80] : ex.Message;
            }

            return new
            {
                status,
                ip,
                port,
                porticoId   = portId,
                cooldownS   = cooldown,
                latencyMs   = latency,
                detail,
                protocol    = "TCP/Yazneo",
                frameFormat = "EPC bytes 9–21",
            };
        }

        // ═════════════════════════════════════════════════════════════════════
        // JETSON
        // ═════════════════════════════════════════════════════════════════════

        private async Task<object> GetJetsonDetailAsync()
        {
            var baseUrl = _config["Jetson:MetricsUrl"] ?? "http://192.168.1.100:5500";
            var timeout = int.Parse(_config["Jetson:TimeoutMs"] ?? "3000");

            try
            {
                using var cts = new System.Threading.CancellationTokenSource(timeout);
                var res = await _jetsonClient.GetAsync($"{baseUrl}/metrics", cts.Token);

                if (!res.IsSuccessStatusCode)
                    return JetsonOffline(baseUrl, "Agente no responde");

                var raw = await res.Content.ReadFromJsonAsync<JetsonMetrics>(
                    new JsonSerializerOptions { PropertyNameCaseInsensitive = true });

                if (raw is null)
                    return JetsonOffline(baseUrl, "Respuesta vacía");

                return new
                {
                    status           = "online",
                    metricsUrl       = baseUrl,
                    detectorRunning  = raw.DetectorRunning,
                    uptimeS          = raw.UptimeS,
                    cpu = new
                    {
                        avgPct   = raw.Cpu?.AvgPct ?? 0,
                        coresPct = raw.Cpu?.CoresPct ?? Array.Empty<int>(),
                        tempC    = raw.Cpu?.TempC ?? -1,
                    },
                    gpu = new
                    {
                        loadPct = raw.Gpu?.LoadPct ?? -1,
                        tempC   = raw.Gpu?.TempC   ?? -1,
                    },
                    ram = new
                    {
                        usedMb  = raw.Ram?.UsedMb  ?? 0,
                        totalMb = raw.Ram?.TotalMb ?? 0,
                        pct     = raw.Ram?.Pct     ?? 0,
                    },
                    disk = new
                    {
                        usedGb  = raw.Disk?.UsedGb  ?? 0,
                        totalGb = raw.Disk?.TotalGb ?? 0,
                        pct     = raw.Disk?.Pct     ?? 0,
                    },
                };
            }
            catch (Exception ex)
            {
                var msg = ex.Message.Length > 80 ? ex.Message[..80] : ex.Message;
                return JetsonOffline(baseUrl, msg);
            }
        }

        private static object JetsonOffline(string url, string detail) => new
        {
            status          = "offline",
            metricsUrl      = url,
            detectorRunning = false,
            detail,
            cpu  = new { avgPct = 0, coresPct = Array.Empty<int>(), tempC = -1.0 },
            gpu  = new { loadPct = -1, tempC = -1.0 },
            ram  = new { usedMb = 0, totalMb = 0, pct = 0.0 },
            disk = new { usedGb = 0.0, totalGb = 0.0, pct = 0.0 },
        };

        // ═════════════════════════════════════════════════════════════════════
        // DTOs de MediaMTX
        // ═════════════════════════════════════════════════════════════════════

        private class MtxPath
        {
            public bool?   ready         { get; set; }
            public int?    readyReaders  { get; set; }
            public int?    totalReaders  { get; set; }
            public long?   bytesReceived { get; set; }
            public long?   bytesSent     { get; set; }
            public string? createdAt     { get; set; }
            public MtxSource? source     { get; set; }
        }
        private class MtxSource { public string? type { get; set; } }
        private class MtxPathList  { public List<MtxPath>?    Items { get; set; } }
        private class MtxSessionList { public List<object>? Items { get; set; } }

        // ═════════════════════════════════════════════════════════════════════
        // DTOs del agente Jetson
        // ═════════════════════════════════════════════════════════════════════

        private class JetsonMetrics
        {
            [JsonPropertyName("detector_running")] public bool   DetectorRunning { get; set; }
            [JsonPropertyName("uptime_s")]         public int    UptimeS         { get; set; }
            [JsonPropertyName("cpu")]              public JCpu?  Cpu             { get; set; }
            [JsonPropertyName("gpu")]              public JGpu?  Gpu             { get; set; }
            [JsonPropertyName("ram")]              public JRam?  Ram             { get; set; }
            [JsonPropertyName("disk")]             public JDisk? Disk            { get; set; }
        }
        private class JCpu
        {
            [JsonPropertyName("avg_pct")]   public double  AvgPct   { get; set; }
            [JsonPropertyName("cores_pct")] public int[]?  CoresPct { get; set; }
            [JsonPropertyName("temp_c")]    public double  TempC    { get; set; }
        }
        private class JGpu
        {
            [JsonPropertyName("load_pct")] public int    LoadPct { get; set; }
            [JsonPropertyName("temp_c")]   public double TempC   { get; set; }
        }
        private class JRam
        {
            [JsonPropertyName("used_mb")]  public int    UsedMb  { get; set; }
            [JsonPropertyName("total_mb")] public int    TotalMb { get; set; }
            [JsonPropertyName("pct")]      public double Pct     { get; set; }
        }
        private class JDisk
        {
            [JsonPropertyName("used_gb")]  public double UsedGb  { get; set; }
            [JsonPropertyName("total_gb")] public double TotalGb { get; set; }
            [JsonPropertyName("pct")]      public double Pct     { get; set; }
        }
    }
}

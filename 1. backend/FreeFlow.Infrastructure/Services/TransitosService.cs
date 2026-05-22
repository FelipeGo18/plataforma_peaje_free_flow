using FreeFlow.Core.DTOs.Transitos;
using FreeFlow.Core.Interfaces;
using FreeFlow.Infrastructure.Models.Transitos;
using FreeFlow.Infrastructure.Models.Vehiculos;
using FreeFlow.Infrastructure.Models.Infracciones;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Configuration;
using System.Net.Http.Headers;
using System.Text.Json;
using Supabase;

namespace FreeFlow.Infrastructure.Services
{
    public class TransitosService : ITransitosService
    {
        private readonly Client _supabase;
        private readonly ITarifasService _tarifasService;
        private readonly IStripePagosService _stripePagosService;
        private readonly IEmailService _emailService;
        private readonly IConfiguration _config;
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly Microsoft.Extensions.Caching.Memory.IMemoryCache _cache;

        private static readonly TimeSpan VENTANA_DEDUP = TimeSpan.FromSeconds(30);
        private static readonly object _lock = new object();

        public TransitosService(
            Client supabase, 
            ITarifasService tarifasService, 
            IStripePagosService stripePagosService,
            IEmailService emailService,
            IConfiguration config,
            IHttpClientFactory httpClientFactory,
            Microsoft.Extensions.Caching.Memory.IMemoryCache cache)
        {
            _supabase = supabase;
            _tarifasService = tarifasService;
            _stripePagosService = stripePagosService;
            _emailService = emailService;
            _config = config;
            _httpClientFactory = httpClientFactory;
            _cache = cache;
        }

        public async Task<TransitoResponseDto> ProcesarAsync(TransitoRequestDto dto)
        {
            var placa = dto.Placa.Texto.Trim().ToUpperInvariant();

            // 0. Deduplicación concurrente en memoria (evita race conditions)
            var cacheKey = $"transito_lock_{placa}_{dto.PorticoId}";
            lock (_lock)
            {
                if (_cache.TryGetValue(cacheKey, out TransitoResponseDto? cachedDto))
                {
                    // Ya se procesó exitosamente en los últimos 30s
                    if (cachedDto != null) return cachedDto;
                    
                    // Si es null, está actualmente en proceso por otro hilo. Bloquear duplicado!
                    return new TransitoResponseDto { Placa = placa, Estado = "procesando_duplicado" };
                }

                // Usar un DTO marcador para indicar que está en proceso y no es null
                var placeholder = new TransitoResponseDto { Placa = placa, Estado = "en_proceso" };
                _cache.Set(cacheKey, placeholder, TimeSpan.FromSeconds(30));
            }

            // 1. Deduplicación por transitoId
            var existente = await _supabase.From<TransitoModel>()
                .Where(t => t.TransitoId == dto.TransitoId).Get();
            if (existente.Models.Any())
            {
                var cachedResponse = MapToDto(existente.Models.First());
                _cache.Set(cacheKey, cachedResponse, VENTANA_DEDUP);
                return cachedResponse;
            }

            // 2. Deduplicación temporal: mismo pórtico + placa en los últimos 30s
            var desde = dto.Timestamp.Subtract(VENTANA_DEDUP);
            var reciente = await _supabase.From<TransitoModel>()
                .Where(t => t.Placa == placa && t.PorticoId == dto.PorticoId)
                .Order("timestamp", Supabase.Postgrest.Constants.Ordering.Descending)
                .Limit(1)
                .Get();
            var ultimo = reciente.Models.FirstOrDefault();
            if (ultimo != null && ultimo.Timestamp >= desde)
                return MapToDto(ultimo);

            // 3. Buscar vehículo registrado → obtener userId y categoría
            var vehiculoResp = await _supabase.From<VehiculoModel>()
                .Where(v => v.Placa == placa && v.Activo == true).Get();
            var vehiculo = vehiculoResp.Models.FirstOrDefault();

            var categoria = vehiculo?.Categoria ?? dto.CategoriaVehicular ?? "I";
            var monto = await _tarifasService.GetValorAsync(categoria);

            string estado;
            string? userId = vehiculo?.UserId;

            if (vehiculo == null)
            {
                estado = "infraccion";
            }
            else
            {
                var descripcion = $"Peaje {dto.PorticoId} — placa {placa}";
                Console.WriteLine($"[Tránsito] Procesando: {placa} | User: {userId} | Categoría: {categoria} | Monto: ${monto}");

                // Si el monto es $0 (ej: motos exentas), marcar como cobrado sin intentar pago
                if (monto == 0)
                {
                    Console.WriteLine($"[Cobro] ✓ Vehículo exento de pago (Categoría {categoria}) - {placa}");
                    estado = "cobrado";
                }
                else
                {
                    // Intentar cobro automático con Stripe (Off-Session)
                    bool cobroStripeExitoso = await _stripePagosService.CobrarPeajeAsync(userId!, monto, descripcion);

                    if (cobroStripeExitoso)
                    {
                        Console.WriteLine($"[Cobro] ✓ Stripe exitoso para {placa}");
                        estado = "cobrado";

                        // Enviar recibo por correo (fire-and-forget, no bloquea el tránsito)
                        _ = EnviarReciboAsync(userId!, placa, dto.PorticoId, monto, dto.Timestamp);
                    }
                    else
                    {
                        Console.WriteLine($"[Cobro] ✗ Stripe falló para {placa} → Estado: pendiente");
                        estado = "pendiente";
                    }
                }
            }
            var transito = new TransitoModel
            {
                Id = Guid.NewGuid().ToString(),
                TransitoId = dto.TransitoId,
                PorticoId = dto.PorticoId,
                Placa = placa,
                UserId = userId,
                Categoria = categoria,
                Monto = monto,
                Estado = estado,
                ImagenUrl = dto.Placa.ImagenUrl,
                Timestamp = dto.Timestamp,
                OrigenDeteccion = dto.OrigenDeteccion
            };

            var response = await _supabase.From<TransitoModel>().Insert(transito);
            var transitoInsertado = response.Models.FirstOrDefault() ?? transito;

            // 4. Si es infracción, crear el registro asociado DESPUÉS de tener el tránsito en DB
            if (estado == "infraccion")
            {
                await CrearInfraccionAsync(transitoInsertado.Id!, placa, dto.Placa.ImagenUrl);
            }

            var finalDto = MapToDto(transitoInsertado);
            _cache.Set(cacheKey, finalDto, VENTANA_DEDUP);

            return finalDto;
        }

        public async Task<TransitoResponseDto> ProcesarRfidAsync(TransitoRfidRequestDto dto)
        {
            var rfidTag = dto.RfidTag.Trim().ToUpperInvariant();

            // 0. Deduplicación concurrente para evitar infracciones múltiples del mismo tag
            var cacheKey = $"rfid_infraccion_lock_{rfidTag}_{dto.PorticoId}";
            lock (_lock)
            {
                if (_cache.TryGetValue(cacheKey, out TransitoResponseDto? cachedDto))
                {
                    if (cachedDto != null) return cachedDto;
                    return new TransitoResponseDto { Placa = "RFID-" + rfidTag[^8..], Estado = "procesando_duplicado" };
                }
                var placeholder = new TransitoResponseDto { Placa = "RFID-" + rfidTag[^8..], Estado = "en_proceso" };
                _cache.Set(cacheKey, placeholder, TimeSpan.FromSeconds(30));
            }

            var vehiculoResp = await _supabase.From<VehiculoModel>()
                .Where(v => v.RfidTag == rfidTag && v.Activo == true).Get();
            var vehiculo = vehiculoResp.Models.FirstOrDefault();

            if (vehiculo == null)
            {
                var transito = new TransitoModel
                {
                    Id = Guid.NewGuid().ToString(),
                    TransitoId = Guid.NewGuid().ToString(),
                    PorticoId = dto.PorticoId,
                    Placa = "RFID-" + rfidTag[^8..],
                    UserId = null,
                    Categoria = dto.CategoriaVehicular ?? "I",
                    Monto = 0,
                    Estado = "infraccion",
                    Timestamp = dto.Timestamp == default ? DateTime.UtcNow : dto.Timestamp,
                    OrigenDeteccion = "rfid"
                };
                var response = await _supabase.From<TransitoModel>().Insert(transito);
                var inserted = response.Models.FirstOrDefault() ?? transito;
                await CrearInfraccionAsync(inserted.Id!, "RFID-" + rfidTag[^8..], null);
                
                var finalDto = MapToDto(inserted);
                _cache.Set(cacheKey, finalDto, VENTANA_DEDUP);
                return finalDto;
            }

            var placa = vehiculo.Placa;
            var transitoRequest = new TransitoRequestDto
            {
                TransitoId = Guid.NewGuid().ToString(),
                PorticoId = dto.PorticoId,
                Timestamp = dto.Timestamp == default ? DateTime.UtcNow : dto.Timestamp,
                Placa = new PlacaDto { Texto = placa, Confianza = 1.0 },
                CategoriaVehicular = dto.CategoriaVehicular ?? vehiculo.Categoria,
                OrigenDeteccion = "rfid"
            };

            return await ProcesarAsync(transitoRequest);
        }

        public async Task<List<TransitoResponseDto>> GetAllAsync(string? estado = null, string? placa = null, int page = 1, int pageSize = 50)
        {
            var query = _supabase.From<TransitoModel>();
            var response = await query.Order("timestamp", Supabase.Postgrest.Constants.Ordering.Descending)
                .Range((page - 1) * pageSize, page * pageSize - 1)
                .Get();

            var items = response.Models.AsEnumerable();
            if (!string.IsNullOrWhiteSpace(estado)) items = items.Where(t => t.Estado == estado);
            if (!string.IsNullOrWhiteSpace(placa)) items = items.Where(t => t.Placa.Contains(placa.ToUpperInvariant()));

            return items.Select(MapToDto).ToList();
        }

        public async Task<TransitoResponseDto?> GetByIdAsync(string id)
        {
            var response = await _supabase.From<TransitoModel>().Where(t => t.Id == id).Get();
            var t = response.Models.FirstOrDefault();
            return t == null ? null : MapToDto(t);
        }

        public async Task<List<TransitoResponseDto>> GetByUserAsync(string userId, int page = 1, int pageSize = 50)
        {
            var response = await _supabase.From<TransitoModel>()
                .Where(t => t.UserId == userId)
                .Order("timestamp", Supabase.Postgrest.Constants.Ordering.Descending)
                .Range((page - 1) * pageSize, page * pageSize - 1)
                .Get();
            return response.Models.Select(MapToDto).ToList();
        }

        public async Task<bool> PagarPendienteAsync(string userId, string transitoId)
        {
            var response = await _supabase.From<TransitoModel>().Where(t => t.Id == transitoId).Get();
            var transito = response.Models.FirstOrDefault();

            if (transito == null || transito.UserId != userId || transito.Estado != "pendiente")
                return false;

            var descripcion = $"Cobro manual: Peaje {transito.PorticoId} — placa {transito.Placa}";
            bool cobroStripeExitoso = await _stripePagosService.CobrarPeajeAsync(userId, transito.Monto, descripcion);

            if (cobroStripeExitoso)
            {
                transito.Estado = "cobrado";
                await _supabase.From<TransitoModel>().Update(transito);
                return true;
            }

            return false;
        }

        private async Task EnviarReciboAsync(string userId, string placa, string portico, decimal monto, DateTime fecha)
        {
            try
            {
                // Llamada directa a la REST API de Supabase Auth Admin (compatible con cualquier versión del SDK)
                var supabaseUrl = _config["Supabase:Url"]?.TrimEnd('/');
                var serviceKey  = _config["Supabase:Key"];

                if (string.IsNullOrWhiteSpace(supabaseUrl) || string.IsNullOrWhiteSpace(serviceKey))
                {
                    Console.WriteLine("[Email] Supabase URL/Key no configurados — recibo omitido.");
                    return;
                }

                var http = _httpClientFactory.CreateClient();
                http.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", serviceKey);
                http.DefaultRequestHeaders.Add("apikey", serviceKey);

                var resp = await http.GetAsync($"{supabaseUrl}/auth/v1/admin/users/{userId}");
                if (!resp.IsSuccessStatusCode)
                {
                    Console.WriteLine($"[Email] No se pudo obtener usuario {userId} (HTTP {(int)resp.StatusCode}).");
                    return;
                }

                var json  = await resp.Content.ReadAsStringAsync();
                var doc   = JsonDocument.Parse(json);
                var email = doc.RootElement.TryGetProperty("email", out var emailProp) ? emailProp.GetString() : null;

                if (!string.IsNullOrWhiteSpace(email))
                {
                    Console.WriteLine($"[Email] Intentando enviar recibo a {email} para placa {placa}...");
                    await _emailService.EnviarReciboPeajeAsync(email, placa, portico, monto, fecha);
                    Console.WriteLine($"[Email] ✓ Recibo enviado a {email} para placa {placa}");
                }
                else
                {
                    Console.WriteLine($"[Email] Usuario {userId} sin email — recibo omitido.");
                }
            }
            catch (Exception ex)
            {
                // No propagar: el correo es opcional, el cobro ya fue exitoso
                Console.WriteLine($"[Email] ERROR al enviar recibo para {placa}: {ex}");
            }
        }

        private async Task CrearInfraccionAsync(string transitoId, string placa, string? imagenUrl)
        {
            var infraccion = new InfraccionModel
            {
                Id = Guid.NewGuid().ToString(),
                TransitoId = transitoId,
                Placa = placa,
                ImagenUrl = imagenUrl,
                Estado = "pendiente",
                CreadoEn = DateTime.UtcNow
            };
            await _supabase.From<InfraccionModel>().Insert(infraccion);
        }

        private static TransitoResponseDto MapToDto(TransitoModel t) => new()
        {
            Id = t.Id,
            TransitoId = t.TransitoId,
            PorticoId = t.PorticoId,
            Placa = t.Placa,
            UserId = t.UserId,
            Categoria = t.Categoria,
            Monto = t.Monto,
            Estado = t.Estado,
            Timestamp = t.Timestamp,
            ImagenUrl = t.ImagenUrl,
            OrigenDeteccion = t.OrigenDeteccion
        };
    }
}

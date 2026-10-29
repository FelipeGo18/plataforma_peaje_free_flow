using FreeFlow.Core.DTOs.Transitos;
using FreeFlow.Core.Interfaces;
using FreeFlow.Domain.Transitos;
using FreeFlow.Domain.Vehiculos;
using FreeFlow.Infrastructure.Models.Transitos;
using FreeFlow.Infrastructure.Models.Vehiculos;
using FreeFlow.Infrastructure.Models.Infracciones;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using System.Net.Http.Headers;
using System.Text.Json;
using Supabase;
using Supabase.Postgrest.Interfaces;

namespace FreeFlow.Infrastructure.Services
{
    /// <summary>
    /// Caso de uso de cobro de tránsitos. Todos los canales de ingesta (HTTP y MQTT, placa y TAG)
    /// terminan en <see cref="ProcesarAsync"/>. Reglas: 4. documentacion/reglas_de_negocio.md.
    /// </summary>
    public class TransitosService : ITransitosService
    {
        private readonly Client _supabase;
        private readonly ITarifasService _tarifasService;
        private readonly IStripePagosService _stripePagosService;
        private readonly ICuentaService _cuentaService;
        private readonly IEmailService _emailService;
        private readonly IConfiguration _config;
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly IMemoryCache _cache;
        private readonly ILogger<TransitosService> _logger;

        private static readonly object _lock = new();

        public TransitosService(
            Client supabase,
            ITarifasService tarifasService,
            IStripePagosService stripePagosService,
            ICuentaService cuentaService,
            IEmailService emailService,
            IConfiguration config,
            IHttpClientFactory httpClientFactory,
            IMemoryCache cache,
            ILogger<TransitosService> logger)
        {
            _supabase = supabase;
            _tarifasService = tarifasService;
            _stripePagosService = stripePagosService;
            _cuentaService = cuentaService;
            _emailService = emailService;
            _config = config;
            _httpClientFactory = httpClientFactory;
            _cache = cache;
            _logger = logger;
        }

        private TimeSpan VentanaDeduplicacion =>
            int.TryParse(_config["Transitos:VentanaDeduplicacionSegundos"], out var s) && s > 0
                ? TimeSpan.FromSeconds(s)
                : ReglasTransito.VentanaDeduplicacion;

        private TimeSpan EsperaPlacaTag =>
            int.TryParse(_config["Transitos:EsperaPlacaTagSegundos"], out var s) && s > 0
                ? TimeSpan.FromSeconds(s)
                : ReglasTransito.EsperaPlacaTag;

        private TimeSpan PlazoPagoPosterior =>
            int.TryParse(_config["Transitos:PlazoPagoPosteriorHoras"], out var h) && h > 0
                ? TimeSpan.FromHours(h)
                : ReglasTransito.PlazoPagoPosterior;

        public async Task<TransitoResponseDto> ProcesarAsync(TransitoRequestDto dto)
        {
            var placa = Placa.Normalizar(dto.Placa.Texto);
            var porticoId = dto.PorticoId?.Trim() ?? string.Empty;
            if (string.IsNullOrEmpty(placa)) throw new ArgumentException("La placa es requerida.");
            if (string.IsNullOrEmpty(porticoId)) throw new ArgumentException("El pórtico es requerido.");

            var transitoId = string.IsNullOrWhiteSpace(dto.TransitoId) ? Guid.NewGuid().ToString() : dto.TransitoId.Trim();
            var timestamp = dto.Timestamp == default ? DateTime.UtcNow : dto.Timestamp.ToUniversalTime();
            var origen = string.IsNullOrWhiteSpace(dto.OrigenDeteccion) ? "camara" : dto.OrigenDeteccion;

            // 0. Primer filtro en memoria (misma instancia): mismo vehículo, pórtico y sensor (RN-02).
            //    Placa y TAG van a la consulta en BD, que los funde en camara+rfid (RN-06).
            var cacheKey = "transito_" + ReglasTransito.ClaveVehiculo(placa, porticoId) + "|" + origen;
            lock (_lock)
            {
                if (_cache.TryGetValue(cacheKey, out TransitoResponseDto? enCache) && enCache != null)
                    return Duplicado(enCache);

                _cache.Set(cacheKey, new TransitoResponseDto { Placa = placa, PorticoId = porticoId, TransitoId = transitoId },
                    VentanaDeduplicacion);
            }

            try
            {
                // 1. Idempotencia por transitoId (RN-03).
                var mismoId = await BuscarPorTransitoIdAsync(transitoId);
                if (mismoId != null) return Duplicado(MapToDto(mismoId));

                // 2. Mismo vehículo + pórtico dentro de la ventana, en la BD (cubre varias instancias, RN-04).
                //    Placa y TAG usan la espera de RN-06; el que llegue después no cobra.
                var reciente = await BuscarRecienteAsync(placa, porticoId, timestamp, origen);
                if (reciente != null)
                {
                    await FusionarOrigenAsync(reciente, origen);
                    return Duplicado(MapToDto(reciente));
                }

                // 3. Vehículo y categoría (RN-09, RN-10).
                var vehiculo = await BuscarVehiculoPorPlacaAsync(placa);
                var categoria = ReglasTransito.CategoriaParaCobro(
                    vehiculo?.Categoria, vehiculo?.CategoriaVerificada ?? false, dto.CategoriaVehicular, placa);

                // 4. Tarifa vigente en la fecha del tránsito y del pórtico (RN-11).
                var monto = await _tarifasService.GetValorAsync(categoria.Codigo, porticoId, timestamp);
                if (monto == null)
                    _logger.LogWarning("ALERTA: sin tarifa vigente para categoría {Categoria} en {Portico} ({Fecha:o}). El tránsito queda pendiente.",
                        categoria.Codigo, porticoId, timestamp);

                // 5. Se registra primero: el índice único de transito_id resuelve carreras entre instancias.
                var exento = monto == 0m;
                var transito = new TransitoModel
                {
                    Id = Guid.NewGuid().ToString(),
                    TransitoId = transitoId,
                    PorticoId = porticoId,
                    Placa = placa,
                    UserId = vehiculo?.UserId,
                    Categoria = categoria.Codigo,
                    CategoriaEstimada = categoria.Estimada,
                    Monto = monto ?? 0m,
                    Estado = exento ? EstadosTransito.Exento : EstadosTransito.Pendiente,
                    VenceEn = exento ? null : ReglasTransito.VenceEn(timestamp, PlazoPagoPosterior),
                    ImagenUrl = dto.Placa.ImagenUrl,
                    Timestamp = timestamp,
                    OrigenDeteccion = origen
                };

                var insertado = await InsertarAsync(transito);
                if (insertado == null)
                {
                    var existente = await BuscarPorTransitoIdAsync(transitoId);
                    return existente != null ? Duplicado(MapToDto(existente)) : MapToDto(transito);
                }
                transito = insertado;

                // 6. Cobro: saldo primero, tarjeta de respaldo (RN-16). Si no hay cuenta o falla, queda pendiente 72 h (RN-01).
                if (transito.Estado == EstadosTransito.Pendiente && transito.UserId != null && transito.Monto > 0)
                {
                    var descripcion = $"Peaje {porticoId} — placa {placa}";
                    var medio = await IntentarCobroAsync(transito.UserId, transito.Monto, transitoId, descripcion,
                        $"transito-{transitoId}");

                    if (medio != null)
                    {
                        transito = await MarcarCobradoAsync(transito, medio);
                        _ = EnviarReciboAsync(transito.UserId!, placa, porticoId, transito.Monto, timestamp);
                    }
                    else
                    {
                        _logger.LogInformation("Tránsito {TransitoId} ({Placa}) sin cobro: pendiente hasta {VenceEn:o}",
                            transitoId, placa, transito.VenceEn);
                    }
                }

                var final = MapToDto(transito);
                _cache.Set(cacheKey, final, VentanaDeduplicacion);
                return final;
            }
            catch
            {
                _cache.Remove(cacheKey);
                throw;
            }
        }

        public async Task<TransitoResponseDto> ProcesarRfidAsync(TransitoRfidRequestDto dto)
        {
            var rfidTag = dto.RfidTag.Trim().ToUpperInvariant();
            if (string.IsNullOrEmpty(rfidTag)) throw new ArgumentException("El TAG RFID es requerido.");

            var vehiculoResp = await _supabase.From<VehiculoModel>()
                .Where(v => v.RfidTag == rfidTag && v.Activo == true).Get();
            var vehiculo = vehiculoResp.Models.FirstOrDefault();

            // Un TAG sin vehículo no es infracción inmediata: entra como pendiente sin cuenta (RN-01).
            var request = new TransitoRequestDto
            {
                TransitoId = string.IsNullOrWhiteSpace(dto.TransitoId) ? Guid.NewGuid().ToString() : dto.TransitoId,
                PorticoId = dto.PorticoId,
                Timestamp = dto.Timestamp == default ? DateTime.UtcNow : dto.Timestamp,
                Placa = new PlacaDto
                {
                    Texto = vehiculo?.Placa ?? ReglasTransito.PlacaDesdeTag(rfidTag),
                    Confianza = 1.0
                },
                CategoriaVehicular = dto.CategoriaVehicular,
                OrigenDeteccion = "rfid"
            };

            return await ProcesarAsync(request);
        }

        public async Task<List<TransitoResponseDto>> GetAllAsync(string? estado = null, string? placa = null, int page = 1, int pageSize = 50)
        {
            page = Math.Max(page, 1);
            pageSize = Math.Clamp(pageSize, 1, 200);

            // Los filtros van en la consulta, antes de paginar.
            IPostgrestTable<TransitoModel> query = _supabase.From<TransitoModel>();
            if (!string.IsNullOrWhiteSpace(estado))
                query = query.Where(t => t.Estado == estado);
            if (!string.IsNullOrWhiteSpace(placa))
                query = query.Filter("placa", Supabase.Postgrest.Constants.Operator.ILike, $"%{Placa.Normalizar(placa)}%");

            var response = await query
                .Order("timestamp", Supabase.Postgrest.Constants.Ordering.Descending)
                .Range((page - 1) * pageSize, page * pageSize - 1)
                .Get();

            return response.Models.Select(MapToDto).ToList();
        }

        public async Task<TransitoResponseDto?> GetByIdAsync(string id)
        {
            var response = await _supabase.From<TransitoModel>().Where(t => t.Id == id).Get();
            var t = response.Models.FirstOrDefault();
            return t == null ? null : MapToDto(t);
        }

        public async Task<List<TransitoResponseDto>> GetByUserAsync(string userId, int page = 1, int pageSize = 50)
        {
            page = Math.Max(page, 1);
            pageSize = Math.Clamp(pageSize, 1, 200);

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

            if (transito == null || transito.UserId != userId || transito.Estado != EstadosTransito.Pendiente || transito.Monto <= 0)
                return false;

            // Solo una solicitud a la vez puede cobrar este pendiente (RN-19).
            if (!await ReservarPendienteAsync(transito.Id))
                return false;

            var descripcion = $"Pago posterior: peaje {transito.PorticoId} — placa {transito.Placa}";
            var medio = await IntentarCobroAsync(userId, transito.Monto, transito.TransitoId, descripcion,
                $"transito-{transito.TransitoId}-manual-{Guid.NewGuid():N}");

            if (medio == null)
            {
                transito.PagoEnCursoHasta = null;
                await _supabase.From<TransitoModel>().Update(transito);
                return false;
            }

            await MarcarCobradoAsync(transito, medio);
            _ = EnviarReciboAsync(userId, transito.Placa, transito.PorticoId, transito.Monto, transito.Timestamp);
            return true;
        }

        public async Task<int> VencerPendientesAsync(CancellationToken cancellationToken = default)
        {
            var ahora = DateTime.UtcNow;
            var response = await _supabase.From<TransitoModel>()
                .Where(t => t.Estado == EstadosTransito.Pendiente)
                .Order("vence_en", Supabase.Postgrest.Constants.Ordering.Ascending)
                .Limit(200)
                .Get();

            var vencidos = response.Models.Where(t => t.VenceEn != null && t.VenceEn <= ahora).ToList();
            var procesados = 0;

            foreach (var transito in vencidos)
            {
                if (cancellationToken.IsCancellationRequested) break;

                if (transito.Monto <= 0)
                {
                    _logger.LogWarning("ALERTA: pendiente {TransitoId} vencido sin tarifa; requiere revisión del operador.", transito.TransitoId);
                    continue;
                }

                if (!await ReservarPendienteAsync(transito.Id)) continue;

                // Débito automático antes de escalar (RN-18). Sin cuenta no hay a quién cobrarle.
                if (transito.UserId != null)
                {
                    var medio = await IntentarCobroAsync(transito.UserId, transito.Monto, transito.TransitoId,
                        $"Débito automático: peaje {transito.PorticoId} — placa {transito.Placa}",
                        $"transito-{transito.TransitoId}-vencimiento");

                    if (medio != null)
                    {
                        await MarcarCobradoAsync(transito, medio);
                        _ = EnviarReciboAsync(transito.UserId, transito.Placa, transito.PorticoId, transito.Monto, transito.Timestamp);
                        procesados++;
                        continue;
                    }
                }

                transito.Estado = EstadosTransito.Infraccion;
                transito.PagoEnCursoHasta = null;
                await _supabase.From<TransitoModel>().Update(transito);
                await CrearInfraccionAsync(transito.Id, transito.Placa, transito.ImagenUrl);
                _logger.LogInformation("Tránsito {TransitoId} ({Placa}) venció sin pago: infracción creada.", transito.TransitoId, transito.Placa);
                procesados++;
            }

            return procesados;
        }

        // ── Cobro ──────────────────────────────────────────────────────────────

        /// <summary>Saldo prepago primero; si no alcanza, la tarjeta. Devuelve el medio usado o null.</summary>
        private async Task<string?> IntentarCobroAsync(string userId, decimal monto, string transitoId, string descripcion, string claveTarjeta)
        {
            if (await _cuentaService.DebitarSaldoTransitoAsync(userId, monto, $"transito:{transitoId}", descripcion))
                return MediosPago.Saldo;

            if (await _stripePagosService.CobrarPeajeAsync(userId, monto, descripcion, claveTarjeta))
                return MediosPago.Tarjeta;

            return null;
        }

        private async Task<TransitoModel> MarcarCobradoAsync(TransitoModel transito, string medio)
        {
            transito.Estado = EstadosTransito.Cobrado;
            transito.PagadoCon = medio;
            transito.VenceEn = null;
            transito.PagoEnCursoHasta = null;
            var updated = await _supabase.From<TransitoModel>().Update(transito);
            return updated.Models.FirstOrDefault() ?? transito;
        }

        private async Task<bool> ReservarPendienteAsync(string id)
        {
            try
            {
                var response = await _supabase.Rpc("reservar_transito_pendiente",
                    new Dictionary<string, object> { { "p_id", id } });
                var contenido = response.Content?.Trim();
                return contenido != null && JsonSerializer.Deserialize<bool>(contenido);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "No se pudo reservar el tránsito {Id} para cobro (¿migración SQL aplicada?)", id);
                return false;
            }
        }

        // ── Consultas y escritura ──────────────────────────────────────────────

        private async Task<TransitoModel?> BuscarPorTransitoIdAsync(string transitoId)
        {
            var response = await _supabase.From<TransitoModel>().Where(t => t.TransitoId == transitoId).Get();
            return response.Models.FirstOrDefault();
        }

        private async Task<TransitoModel?> BuscarRecienteAsync(string placa, string porticoId, DateTime timestamp, string origen)
        {
            var response = await _supabase.From<TransitoModel>()
                .Where(t => t.Placa == placa && t.PorticoId == porticoId)
                .Order("timestamp", Supabase.Postgrest.Constants.Ordering.Descending)
                .Limit(20)
                .Get();

            var ventana = VentanaDeduplicacion;
            var espera = EsperaPlacaTag;
            return response.Models.FirstOrDefault(t => ReglasTransito.EsDuplicado(
                t.Timestamp.ToUniversalTime(), timestamp,
                ReglasTransito.VentanaEntre(t.OrigenDeteccion, origen, ventana, espera)));
        }

        private async Task<VehiculoModel?> BuscarVehiculoPorPlacaAsync(string placa)
        {
            var response = await _supabase.From<VehiculoModel>()
                .Where(v => v.Placa == placa && v.Activo == true).Get();
            if (response.Models.Count > 1)
                _logger.LogWarning("ALERTA: la placa {Placa} está activa en {N} cuentas (RN-23).", placa, response.Models.Count);
            return response.Models.FirstOrDefault();
        }

        /// <summary>Si cámara y antena leen el mismo vehículo, el tránsito queda como camara+rfid (RN-06).</summary>
        private async Task FusionarOrigenAsync(TransitoModel existente, string origen)
        {
            if (existente.OrigenDeteccion == origen || existente.OrigenDeteccion == "camara+rfid") return;
            existente.OrigenDeteccion = "camara+rfid";
            await _supabase.From<TransitoModel>().Update(existente);
        }

        /// <summary>Inserta el tránsito. Devuelve null si el transito_id ya existía (otra instancia ganó la carrera).</summary>
        private async Task<TransitoModel?> InsertarAsync(TransitoModel transito)
        {
            try
            {
                var response = await _supabase.From<TransitoModel>().Insert(transito);
                return response.Models.FirstOrDefault() ?? transito;
            }
            catch (Exception ex) when (ex.Message.Contains("23505") || ex.Message.Contains("duplicate key"))
            {
                return null;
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

        /// <summary>Un solo comprobante por cobro (RN-20). Si falla, el cobro ya quedó hecho.</summary>
        private async Task EnviarReciboAsync(string userId, string placa, string portico, decimal monto, DateTime fecha)
        {
            try
            {
                var supabaseUrl = _config["Supabase:Url"]?.TrimEnd('/');
                var serviceKey = _config["Supabase:Key"];
                if (string.IsNullOrWhiteSpace(supabaseUrl) || string.IsNullOrWhiteSpace(serviceKey))
                {
                    _logger.LogWarning("Supabase URL/Key no configurados: recibo omitido.");
                    return;
                }

                var http = _httpClientFactory.CreateClient();
                http.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", serviceKey);
                http.DefaultRequestHeaders.Add("apikey", serviceKey);

                var resp = await http.GetAsync($"{supabaseUrl}/auth/v1/admin/users/{userId}");
                if (!resp.IsSuccessStatusCode)
                {
                    _logger.LogWarning("No se pudo obtener el usuario {UserId} para el recibo (HTTP {Status}).", userId, (int)resp.StatusCode);
                    return;
                }

                using var doc = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
                var email = doc.RootElement.TryGetProperty("email", out var emailProp) ? emailProp.GetString() : null;

                if (!string.IsNullOrWhiteSpace(email))
                    await _emailService.EnviarReciboPeajeAsync(email, placa, portico, monto, fecha);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error enviando el recibo de {Placa}", placa);
            }
        }

        private static TransitoResponseDto Duplicado(TransitoResponseDto dto)
        {
            dto.Duplicado = true;
            return dto;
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
            OrigenDeteccion = t.OrigenDeteccion,
            VenceEn = t.VenceEn,
            PagadoCon = t.PagadoCon,
            CategoriaEstimada = t.CategoriaEstimada
        };
    }
}

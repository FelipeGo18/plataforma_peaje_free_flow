using FreeFlow.Core.DTOs.Transitos;
using FreeFlow.Core.Interfaces;
using FreeFlow.Infrastructure.Models.Transitos;
using FreeFlow.Infrastructure.Models.Vehiculos;
using FreeFlow.Infrastructure.Models.Infracciones;
using Supabase;

namespace FreeFlow.Infrastructure.Services
{
    public class TransitosService : ITransitosService
    {
        private readonly Client _supabase;
        private readonly ITarifasService _tarifasService;
        private readonly ICuentaService _cuentaService;
        private readonly IStripePagosService _stripePagosService;

        private static readonly TimeSpan VENTANA_DEDUP = TimeSpan.FromSeconds(30);

        public TransitosService(Client supabase, ITarifasService tarifasService, ICuentaService cuentaService, IStripePagosService stripePagosService)
        {
            _supabase = supabase;
            _tarifasService = tarifasService;
            _cuentaService = cuentaService;
            _stripePagosService = stripePagosService;
        }

        public async Task<TransitoResponseDto> ProcesarAsync(TransitoRequestDto dto)
        {
            var placa = dto.Placa.Texto.Trim().ToUpperInvariant();

            // 1. Deduplicación por transitoId
            var existente = await _supabase.From<TransitoModel>()
                .Where(t => t.TransitoId == dto.TransitoId).Get();
            if (existente.Models.Any())
                return MapToDto(existente.Models.First());

            // 2. Deduplicación temporal: mismo pórtico + placa en los últimos 30s
            var desde = dto.Timestamp.Subtract(VENTANA_DEDUP);
            var reciente = await _supabase.From<TransitoModel>()
                .Where(t => t.Placa == placa && t.PorticoId == dto.PorticoId)
                .Get();
            if (reciente.Models.Any(t => t.Timestamp >= desde))
                return MapToDto(reciente.Models.OrderByDescending(t => t.Timestamp).First());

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
                    // Registrar movimiento con monto 0 para auditoría
                    await _cuentaService.RegistrarMovimientoAsync(
                        userId!, "transito_exento", 0, $"Tránsito exento: {descripcion}");
                }
                else
                {
                    // 1. Intentar cobro automático con Stripe (Off-Session)
                    bool cobroStripeExitoso = await _stripePagosService.CobrarPeajeAsync(userId!, monto, descripcion);

                    if (cobroStripeExitoso)
                    {
                        Console.WriteLine($"[Cobro] ✓ Stripe exitoso para {placa}");
                        estado = "cobrado";
                        // Registrar el movimiento en la cuenta para que el usuario lo vea
                        await _cuentaService.RegistrarMovimientoAsync(
                            userId!, "debito_tarjeta", monto, $"Cargo en Tarjeta: {descripcion}");
                    }
                    else
                    {
                        Console.WriteLine($"[Cobro] Stripe falló, intentando saldo prepago...");
                        // 2. Fallback: intentar débito de saldo prepago
                        var cuenta = await _cuentaService.GetSaldoAsync(userId!);
                        if (cuenta.Saldo >= monto)
                        {
                            Console.WriteLine($"[Cobro] ✓ Saldo prepago exitoso para {placa} (Saldo: ${cuenta.Saldo})");
                            await _cuentaService.DebitarAsync(userId!, monto);
                            await _cuentaService.RegistrarMovimientoAsync(
                                userId!, "debito", monto, descripcion);
                            estado = "cobrado";
                        }
                        else
                        {
                            Console.WriteLine($"[Cobro] ✗ Saldo insuficiente para {placa} (Saldo: ${cuenta.Saldo}, Requerido: ${monto}) → Estado: pendiente");
                            estado = "pendiente";
                        }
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
                Timestamp = dto.Timestamp
            };

            var response = await _supabase.From<TransitoModel>().Insert(transito);
            var transitoInsertado = response.Models.FirstOrDefault() ?? transito;

            // 4. Si es infracción, crear el registro asociado DESPUÉS de tener el tránsito en DB
            if (estado == "infraccion")
            {
                await CrearInfraccionAsync(transitoInsertado.Id!, placa, dto.Placa.ImagenUrl);
            }

            return MapToDto(transitoInsertado);
        }

        public async Task<TransitoResponseDto> ProcesarRfidAsync(TransitoRfidRequestDto dto)
        {
            var rfidTag = dto.RfidTag.Trim().ToUpperInvariant();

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
                    Timestamp = dto.Timestamp == default ? DateTime.UtcNow : dto.Timestamp
                };
                var response = await _supabase.From<TransitoModel>().Insert(transito);
                var inserted = response.Models.FirstOrDefault() ?? transito;
                await CrearInfraccionAsync(inserted.Id!, "RFID-" + rfidTag[^8..], null);
                return MapToDto(inserted);
            }

            var placa = vehiculo.Placa;
            var transitoRequest = new TransitoRequestDto
            {
                TransitoId = Guid.NewGuid().ToString(),
                PorticoId = dto.PorticoId,
                Timestamp = dto.Timestamp == default ? DateTime.UtcNow : dto.Timestamp,
                Placa = new PlacaDto { Texto = placa, Confianza = 1.0 },
                CategoriaVehicular = dto.CategoriaVehicular ?? vehiculo.Categoria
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
                
                await _cuentaService.RegistrarMovimientoAsync(
                    userId, "debito_tarjeta", transito.Monto, $"Cargo en Tarjeta (Manual): {descripcion}");
                return true;
            }

            return false;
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
            ImagenUrl = t.ImagenUrl
        };
    }
}

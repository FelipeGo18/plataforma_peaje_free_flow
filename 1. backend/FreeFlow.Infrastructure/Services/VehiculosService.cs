using FreeFlow.Core.DTOs.Vehiculos;
using FreeFlow.Core.Interfaces;
using FreeFlow.Domain.Tarifas;
using FreeFlow.Domain.Vehiculos;
using FreeFlow.Infrastructure.Models.Vehiculos;
using Supabase;

namespace FreeFlow.Infrastructure.Services
{
    public class VehiculosService : IVehiculosService
    {
        private const int LimitePersonaNatural = 5;

        private readonly Client _supabase;

        public VehiculosService(Client supabase)
        {
            _supabase = supabase;
        }

        public async Task<List<VehiculoDto>> GetByUserAsync(string userId)
        {
            var response = await _supabase
                .From<VehiculoModel>()
                .Where(v => v.UserId == userId && v.Activo == true)
                .Order("creado_en", Supabase.Postgrest.Constants.Ordering.Descending)
                .Get();

            return response.Models.Select(MapToDto).ToList();
        }

        public async Task<VehiculoDto> CreateAsync(string userId, CreateVehiculoDto dto)
        {
            var placa = Placa.Normalizar(dto.Placa);
            var categoria = ValidarPlacaYCategoria(placa, dto.Categoria);

            var propios = await _supabase
                .From<VehiculoModel>()
                .Where(v => v.UserId == userId && v.Activo == true)
                .Get();

            if (propios.Models.Count >= LimitePersonaNatural)
                throw new InvalidOperationException($"Límite de {LimitePersonaNatural} vehículos por cuenta alcanzado.");

            // Una placa activa pertenece a una sola cuenta en todo el sistema (RN-23).
            var mismaPlaca = await _supabase
                .From<VehiculoModel>()
                .Where(v => v.Placa == placa && v.Activo == true)
                .Get();

            if (mismaPlaca.Models.Any(v => v.UserId == userId))
                throw new InvalidOperationException($"La placa {placa} ya está registrada en tu cuenta.");
            if (mismaPlaca.Models.Any())
                throw new InvalidOperationException($"La placa {placa} ya está registrada en otra cuenta. Si es tuya, radica una PQR.");

            var rfid = await ValidarRfidAsync(dto.RfidTag, vehiculoIdPropio: null);

            var model = new VehiculoModel
            {
                Id = Guid.NewGuid().ToString(),
                UserId = userId,
                Placa = placa,
                Marca = dto.Marca.Trim(),
                Modelo = dto.Modelo.Trim(),
                Anio = dto.Anio,
                Categoria = categoria,
                // Las categorías exentas se cobran como I hasta que el staff las confirme (RN-10).
                CategoriaVerificada = !Categorias.RequiereVerificacion(categoria),
                RfidTag = rfid,
                Activo = true,
                CreadoEn = DateTime.UtcNow
            };

            var response = await _supabase.From<VehiculoModel>().Insert(model);
            return MapToDto(response.Models.FirstOrDefault() ?? model);
        }

        public async Task<VehiculoDto> UpdateAsync(string userId, string vehiculoId, CreateVehiculoDto dto)
        {
            var response = await _supabase
                .From<VehiculoModel>()
                .Where(v => v.Id == vehiculoId && v.UserId == userId)
                .Get();

            var vehiculo = response.Models.FirstOrDefault()
                ?? throw new KeyNotFoundException("Vehículo no encontrado.");

            var categoria = ValidarPlacaYCategoria(vehiculo.Placa, dto.Categoria);
            var rfid = await ValidarRfidAsync(dto.RfidTag, vehiculoIdPropio: vehiculoId);

            if (!string.Equals(vehiculo.Categoria, categoria, StringComparison.OrdinalIgnoreCase))
            {
                vehiculo.Categoria = categoria;
                // Cambiar a una categoría exenta vuelve a requerir verificación del staff.
                vehiculo.CategoriaVerificada = !Categorias.RequiereVerificacion(categoria);
            }

            vehiculo.Marca = dto.Marca.Trim();
            vehiculo.Modelo = dto.Modelo.Trim();
            vehiculo.Anio = dto.Anio;
            vehiculo.RfidTag = rfid;

            var updated = await _supabase.From<VehiculoModel>().Update(vehiculo);
            return MapToDto(updated.Models.FirstOrDefault() ?? vehiculo);
        }

        public async Task DeleteAsync(string userId, string vehiculoId)
        {
            var response = await _supabase
                .From<VehiculoModel>()
                .Where(v => v.Id == vehiculoId && v.UserId == userId)
                .Get();

            var vehiculo = response.Models.FirstOrDefault()
                ?? throw new KeyNotFoundException("Vehículo no encontrado.");

            vehiculo.Activo = false;
            await _supabase.From<VehiculoModel>().Update(vehiculo);
        }

        public async Task<List<VehiculoDto>> GetPorVerificarAsync()
        {
            var response = await _supabase
                .From<VehiculoModel>()
                .Where(v => v.Activo == true && v.CategoriaVerificada == false)
                .Order("creado_en", Supabase.Postgrest.Constants.Ordering.Ascending)
                .Get();

            return response.Models.Select(MapToDto).ToList();
        }

        public async Task<VehiculoDto> VerificarCategoriaAsync(string vehiculoId, string categoriaConfirmada)
        {
            var response = await _supabase
                .From<VehiculoModel>()
                .Where(v => v.Id == vehiculoId && v.Activo == true)
                .Get();

            var vehiculo = response.Models.FirstOrDefault()
                ?? throw new KeyNotFoundException("Vehículo no encontrado.");

            vehiculo.Categoria = ValidarPlacaYCategoria(vehiculo.Placa, categoriaConfirmada);
            vehiculo.CategoriaVerificada = true;

            var updated = await _supabase.From<VehiculoModel>().Update(vehiculo);
            return MapToDto(updated.Models.FirstOrDefault() ?? vehiculo);
        }

        /// <summary>Formato de placa (RN-22), catálogo (RN-07) y coherencia placa ↔ categoría.</summary>
        private static string ValidarPlacaYCategoria(string placa, string? categoriaSolicitada)
        {
            var categoria = Categorias.Normalizar(categoriaSolicitada)
                ?? throw new ArgumentException($"La categoría '{categoriaSolicitada}' no existe.");

            var error = Placa.ValidarCategoria(placa, categoria);
            if (error != null) throw new ArgumentException(error);

            return categoria;
        }

        /// <summary>Un TAG pertenece a un solo vehículo en todo el sistema (RN-25).</summary>
        private async Task<string?> ValidarRfidAsync(string? rfidTag, string? vehiculoIdPropio)
        {
            if (string.IsNullOrWhiteSpace(rfidTag)) return null;

            var rfidNorm = rfidTag.Trim().ToUpperInvariant();
            var existentes = await _supabase
                .From<VehiculoModel>()
                .Where(v => v.RfidTag == rfidNorm && v.Activo == true)
                .Get();

            if (existentes.Models.Any(v => v.Id != vehiculoIdPropio))
                throw new InvalidOperationException(
                    $"El tag RFID '{rfidNorm}' ya está asociado a otro vehículo. Cada tag es único.");

            return rfidNorm;
        }

        private static VehiculoDto MapToDto(VehiculoModel m) => new()
        {
            Id = m.Id,
            Placa = m.Placa,
            Marca = m.Marca,
            Modelo = m.Modelo,
            Anio = m.Anio,
            Categoria = m.Categoria,
            CategoriaVerificada = m.CategoriaVerificada,
            RfidTag = m.RfidTag,
            Activo = m.Activo,
            CreadoEn = m.CreadoEn
        };
    }
}

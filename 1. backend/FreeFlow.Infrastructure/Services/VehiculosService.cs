using FreeFlow.Core.DTOs.Vehiculos;
using FreeFlow.Core.Interfaces;
using FreeFlow.Infrastructure.Models.Vehiculos;
using Supabase;

namespace FreeFlow.Infrastructure.Services
{
    public class VehiculosService : IVehiculosService
    {
        private readonly Client _supabase;
        private static readonly System.Text.RegularExpressions.Regex _placaRegex =
            new(@"^[A-Z]{3}\d{3}$", System.Text.RegularExpressions.RegexOptions.IgnoreCase);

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
            var placa = dto.Placa.Trim().ToUpperInvariant();

            if (!_placaRegex.IsMatch(placa))
                throw new ArgumentException("Formato de placa inválido. Use 3 letras + 3 dígitos (ej: ABC123).");

            var existing = await _supabase
                .From<VehiculoModel>()
                .Where(v => v.UserId == userId && v.Activo == true)
                .Get();

            if (existing.Models.Count >= 5)
                throw new InvalidOperationException("Límite de 5 vehículos por cuenta alcanzado.");

            if (existing.Models.Any(v => v.Placa == placa))
                throw new InvalidOperationException($"La placa {placa} ya está registrada en tu cuenta.");

            // Validar que el RFID no esté ya asignado a OTRO vehículo (en toda la BD)
            if (!string.IsNullOrWhiteSpace(dto.RfidTag))
            {
                var rfidNorm = dto.RfidTag.Trim().ToUpperInvariant();
                var rfidExisting = await _supabase
                    .From<VehiculoModel>()
                    .Where(v => v.RfidTag == rfidNorm)
                    .Get();

                if (rfidExisting.Models.Any())
                    throw new InvalidOperationException(
                        $"El tag RFID '{rfidNorm}' ya está asociado a otro vehículo. Cada tag es único.");
            }

            var model = new VehiculoModel
            {
                Id = Guid.NewGuid().ToString(),
                UserId = userId,
                Placa = placa,
                Marca = dto.Marca.Trim(),
                Modelo = dto.Modelo.Trim(),
                Anio = dto.Anio,
                Categoria = dto.Categoria,
                RfidTag = dto.RfidTag?.Trim().ToUpperInvariant(),
                Activo = true,
                CreadoEn = DateTime.UtcNow
            };

            var response = await _supabase.From<VehiculoModel>().Insert(model);
            var inserted = response.Models.FirstOrDefault() ?? model;
            return MapToDto(inserted);
        }

        public async Task<VehiculoDto> UpdateAsync(string userId, string vehiculoId, CreateVehiculoDto dto)
        {
            var response = await _supabase
                .From<VehiculoModel>()
                .Where(v => v.Id == vehiculoId && v.UserId == userId)
                .Get();

            var vehiculo = response.Models.FirstOrDefault()
                ?? throw new KeyNotFoundException("Vehículo no encontrado.");

            // Validar RFID duplicado al editar (ignorar el propio vehículo)
            if (!string.IsNullOrWhiteSpace(dto.RfidTag))
            {
                var rfidNorm = dto.RfidTag.Trim().ToUpperInvariant();
                var rfidExisting = await _supabase
                    .From<VehiculoModel>()
                    .Where(v => v.RfidTag == rfidNorm)
                    .Get();

                if (rfidExisting.Models.Any(v => v.Id != vehiculoId))
                    throw new InvalidOperationException(
                        $"El tag RFID '{rfidNorm}' ya está asociado a otro vehículo. Cada tag es único.");
            }

            vehiculo.Marca = dto.Marca.Trim();
            vehiculo.Modelo = dto.Modelo.Trim();
            vehiculo.Anio = dto.Anio;
            vehiculo.Categoria = dto.Categoria;
            vehiculo.RfidTag = dto.RfidTag?.Trim().ToUpperInvariant();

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

        private static VehiculoDto MapToDto(VehiculoModel m) => new()
        {
            Id = m.Id,
            Placa = m.Placa,
            Marca = m.Marca,
            Modelo = m.Modelo,
            Anio = m.Anio,
            Categoria = m.Categoria,
            RfidTag = m.RfidTag,
            Activo = m.Activo,
            CreadoEn = m.CreadoEn
        };
    }
}

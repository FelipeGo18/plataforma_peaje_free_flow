using FreeFlow.Core.DTOs.Staff;

namespace FreeFlow.Core.Interfaces
{
    public interface IStaffService
    {
        Task<List<StaffUserDto>> GetUsuariosAsync();
        Task<StaffUserDto?> GetUsuarioByIdAsync(Guid id);
        Task<Guid> CreateUsuarioAsync(CreateStaffUserDto request);
        Task<bool> UpdateUsuarioAsync(Guid id, UpdateStaffDto request, string adminToken = "");
        Task<bool> BloquearUsuarioAsync(Guid id, string adminToken = "");
        Task<bool> DesbloquearUsuarioAsync(Guid id, string adminToken = "");
        Task<bool> DeleteUsuarioAsync(Guid id, string adminToken = "");
        Task<List<StaffUserDto>> GetUsuariosFiltradosAsync(string? nombre, string? estado, Guid? rolId, DateTime? fechaDesde, DateTime? fechaHasta);
    }
}
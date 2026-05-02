using FreeFlow.Core.DTOs.Staff;

namespace FreeFlow.Core.Interfaces
{
    public interface IStaffService
    {
        Task<List<StaffUserDto>> GetUsuariosAsync();
        Task<StaffUserDto?> GetUsuarioByIdAsync(Guid id);
        Task<Guid> CreateUsuarioAsync(CreateStaffUserDto request);
        Task<bool> UpdateUsuarioAsync(Guid id, UpdateStaffDto request);
        Task<bool> BloquearUsuarioAsync(Guid id);
        Task<bool> DesbloquearUsuarioAsync(Guid id);
        Task<bool> DeleteUsuarioAsync(Guid id);
    }
}
using FreeFlow.Core.DTOs.Staff;

namespace FreeFlow.Core.Interfaces
{
    public interface IRolesService
    {
        Task<List<RoleDto>> GetRolesAsync();
        Task<Guid> CreateRolAsync(RoleDto request);
        Task<bool> UpdateRolAsync(Guid id, RoleDto request);
        Task<bool> DeleteRolAsync(Guid id);
    }
}
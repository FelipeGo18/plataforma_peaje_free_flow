using FreeFlow.Core.DTOs.Auth;

namespace FreeFlow.Core.Interfaces
{
    public interface IAuthService
    {
        Task<AuthResponseDto> LoginAsync(LoginRequestDto request);
        Task<AuthResponseDto> RegisterAsync(RegisterRequestDto request);
        Task<AuthResponseDto> OAuthLoginAsync(string provider, string? redirectTo = null);
        Task<AuthResponseDto> OAuthCallbackAsync(string accessToken, string? refreshToken = null);
        Task<ProfileResponseDto> GetProfileAsync(string token);
        Task<ProfileResponseDto> UpdateProfileAsync(string token, ProfileRequestDto request);
    }
}
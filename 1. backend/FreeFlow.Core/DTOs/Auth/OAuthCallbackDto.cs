namespace FreeFlow.Core.DTOs.Auth
{
    public class OAuthCallbackDto
    {
        public string AccessToken { get; set; } = string.Empty;
        public string? RefreshToken { get; set; }
    }
}

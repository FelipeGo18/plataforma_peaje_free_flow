namespace FreeFlow.Core.DTOs.Auth
{
    public class OAuthRequestDto
    {
        public string Provider { get; set; } = string.Empty;
        public string? RedirectTo { get; set; }
    }
}

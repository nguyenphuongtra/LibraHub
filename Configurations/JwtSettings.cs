namespace LibraryManagementSystem_BE.Configurations
{
    public class JwtSettings
    {
        public const string SectionName = "JwtSettings";

        public string SigningKey { get; set; } = string.Empty;
        public string Issuer { get; set; } = string.Empty;
        public string Audience { get; set; } = string.Empty;
        public int AccessTokenMinutes { get; set; } = 15;
        public int RefreshTokenDays { get; set; } = 7;
    }
}
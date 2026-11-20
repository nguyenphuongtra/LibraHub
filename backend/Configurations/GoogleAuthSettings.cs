using System;
using Google.Apis.Auth;

namespace LibraryManagementSystem_BE.Configurations
{
    public class GoogleAuthSettings
    {
        public const string SectionName = "GoogleAuth";

        public string ClientId { get; set; } = string.Empty;
    }
}
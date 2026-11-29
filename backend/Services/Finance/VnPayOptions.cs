namespace LibraryManagementSystem_BE.Services.Finance;

public sealed class VnPayOptions
{
    public const string SectionName = "VnPay";
    public string TmnCode { get; set; } = "";
    public string HashSecret { get; set; } = "";
    public string PaymentUrl { get; set; } = "";
    public string ReturnUrl { get; set; } = "";
    public string IpnUrl { get; set; } = "";
}

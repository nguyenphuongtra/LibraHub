using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Extensions.Options;

namespace LibraryManagementSystem_BE.Services.Finance;

public sealed class VnPayService(IOptions<VnPayOptions> options)
{
    private readonly VnPayOptions _options = options.Value;

    public string CreatePaymentUrl(Guid paymentId, decimal amount, string ipAddress)
    {
        EnsureConfigured();
        // VNPay interprets these fields as Vietnam local time (GMT+7), not UTC.
        var now = DateTimeOffset.UtcNow.ToOffset(TimeSpan.FromHours(7)).DateTime;
        var parameters = new SortedDictionary<string, string>(StringComparer.Ordinal)
        {
            ["vnp_Version"] = "2.1.0",
            ["vnp_Command"] = "pay",
            ["vnp_TmnCode"] = _options.TmnCode,
            ["vnp_Amount"] = checked((long)(amount * 100)).ToString(CultureInfo.InvariantCulture),
            ["vnp_CreateDate"] = now.ToString("yyyyMMddHHmmss", CultureInfo.InvariantCulture),
            ["vnp_CurrCode"] = "VND",
            ["vnp_IpAddr"] = NormalizeIp(ipAddress),
            ["vnp_Locale"] = "vn",
            ["vnp_OrderInfo"] = $"Thanh toan khoan phat {paymentId:N}",
            ["vnp_OrderType"] = "other",
            ["vnp_ReturnUrl"] = _options.ReturnUrl,
            ["vnp_TxnRef"] = paymentId.ToString("N"),
            ["vnp_ExpireDate"] = now.AddMinutes(15).ToString("yyyyMMddHHmmss", CultureInfo.InvariantCulture)
        };
        var query = string.Join("&", parameters.Select(p => $"{Encode(p.Key)}={Encode(p.Value)}"));
        var signature = Sign(query);
        return $"{_options.PaymentUrl}?{query}&vnp_SecureHash={signature}";
    }

    public bool IsValid(IDictionary<string, string> values)
    {
        EnsureConfigured();
        if (!values.TryGetValue("vnp_SecureHash", out var supplied)) return false;
        var data = string.Join("&", values.Where(p => p.Key != "vnp_SecureHash" && p.Key != "vnp_SecureHashType")
            .OrderBy(p => p.Key, StringComparer.Ordinal)
            .Select(p => $"{Encode(p.Key)}={Encode(p.Value)}"));
        var expected = Convert.FromHexString(Sign(data));
        byte[] actual;
        try { actual = Convert.FromHexString(supplied); } catch (FormatException) { return false; }
        return expected.Length == actual.Length && CryptographicOperations.FixedTimeEquals(expected, actual);
    }

    public static string? Get(IQueryCollection query, string key) => query.TryGetValue(key, out var value) ? value.ToString() : null;
    private string Sign(string data) => Convert.ToHexString(HMACSHA512.HashData(Encoding.UTF8.GetBytes(_options.HashSecret), Encoding.UTF8.GetBytes(data))).ToLowerInvariant();
    private static string Encode(string value) => System.Net.WebUtility.UrlEncode(value);
    private void EnsureConfigured()
    {
        if (string.IsNullOrWhiteSpace(_options.TmnCode) || string.IsNullOrWhiteSpace(_options.HashSecret) ||
            string.IsNullOrWhiteSpace(_options.PaymentUrl) || string.IsNullOrWhiteSpace(_options.ReturnUrl))
            throw new InvalidOperationException("VNPay settings are incomplete. Configure VNPAY_TMN_CODE, VNPAY_HASH_SECRET, VNPAY_PAYMENT_URL and VNPAY_RETURN_URL.");
    }
    private static string NormalizeIp(string ip) => ip == "::1" ? "127.0.0.1" : ip.Length > 45 ? ip[..45] : ip;
}

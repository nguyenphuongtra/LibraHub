using LibraryManagementSystem_BE.Services.Finance;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;

namespace LibraryManagementSystem_BE.Controllers;

[ApiController]
[Route("api/vnpay")]
public class VnPayController(VnPayService vnPay, FinanceService finance, IConfiguration configuration) : ControllerBase
{
    [AllowAnonymous, HttpGet("return")]
    public async Task<IActionResult> Return()
    {
        var values = Request.Query.ToDictionary(x => x.Key, x => x.Value.ToString());
        if (!vnPay.IsValid(values) || !Guid.TryParseExact(VnPayService.Get(Request.Query, "vnp_TxnRef"), "N", out var paymentId))
            return BadRequest("Invalid VNPay response.");
        var orderAmount = await finance.FindVnPayOrderAmount(paymentId);
        if (!orderAmount.HasValue || !long.TryParse(VnPayService.Get(Request.Query, "vnp_Amount"), out var amount) || amount != checked((long)(orderAmount.Value * 100)))
            return BadRequest("Invalid VNPay amount.");
        var success = VnPayService.Get(Request.Query, "vnp_ResponseCode") == "00" && VnPayService.Get(Request.Query, "vnp_TransactionStatus") == "00";
        bool applied;
        try { applied = await finance.CompleteVnPayPayment(paymentId, VnPayService.Get(Request.Query, "vnp_TransactionNo") ?? "VNPay", success); }
        catch (SqlException ex) when (ex.Number is 51000 or 1205)
        {
            return FrontendResult("pending") ?? Content("VNPay đã nhận thanh toán và đang chờ hệ thống xác nhận. Vui lòng quay lại sau ít phút.", "text/html; charset=utf-8");
        }
        success = success && applied;
        var result = FrontendResult(success ? "true" : "false");
        if (result != null) return result;
        return Content(success ? "Thanh toán VNPay thành công. Bạn có thể quay lại ứng dụng." : "Thanh toán VNPay chưa hoàn tất. Bạn có thể quay lại ứng dụng.", "text/html; charset=utf-8");
    }

    [AllowAnonymous, HttpGet("ipn")]
    public async Task<IActionResult> Ipn()
    {
        var values = Request.Query.ToDictionary(x => x.Key, x => x.Value.ToString());
        if (!vnPay.IsValid(values)) return Ok(new { RspCode = "97", Message = "Invalid signature" });
        if (!Guid.TryParseExact(VnPayService.Get(Request.Query, "vnp_TxnRef"), "N", out var paymentId)) return Ok(new { RspCode = "01", Message = "Order not found" });
        var payment = await finance.FindPayment(paymentId);
        if (payment == null) return Ok(new { RspCode = "01", Message = "Order not found" });
        var orderAmount = await finance.FindVnPayOrderAmount(paymentId);
        if (!orderAmount.HasValue || !long.TryParse(VnPayService.Get(Request.Query, "vnp_Amount"), out var amount) || amount != checked((long)(orderAmount.Value * 100)))
            return Ok(new { RspCode = "04", Message = "Invalid amount" });
        var success = VnPayService.Get(Request.Query, "vnp_ResponseCode") == "00" && VnPayService.Get(Request.Query, "vnp_TransactionStatus") == "00";
        try { await finance.CompleteVnPayPayment(paymentId, VnPayService.Get(Request.Query, "vnp_TransactionNo") ?? "VNPay", success); }
        catch (SqlException ex) when (ex.Number is 51000 or 1205) { return Ok(new { RspCode = "99", Message = "Inventory is busy; retry confirmation" }); }
        return Ok(new { RspCode = "00", Message = "Confirm success" });
    }

    private IActionResult? FrontendResult(string success)
    {
        var frontend = configuration["FRONTEND_URL"];
        if (!Uri.TryCreate(frontend, UriKind.Absolute, out var baseUri)) return null;
        return Redirect(new Uri(baseUri, $"/payments/result?success={success}").ToString());
    }
}

using System.Security.Claims;
using LibraryManagementSystem_BE.Data;
using LibraryManagementSystem_BE.DTOs.Finance;
using LibraryManagementSystem_BE.DTOs.Common;
using LibraryManagementSystem_BE.Services.Finance;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem_BE.Controllers;

[Route("api/[controller]")]
public class PaymentsController(ApplicationDbContext db, FinanceService service, VnPayService vnPay) : FinanceControllerBase
{
    public record VnPayCreateRequest(Guid FineId, decimal Amount);

    [HttpPost("vnpay"), Authorize(Roles = "Admin,Librarian,Member")]
    public async Task<IActionResult> CreateVnPay(VnPayCreateRequest request)
    {
        var payment = await service.CreatePendingVnPayPayment(request.FineId, request.Amount, ReaderScope());
        var ip = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "127.0.0.1";
        return Ok(new { paymentId = payment.Id, paymentUrl = vnPay.CreatePaymentUrl(payment.Id, payment.Amount, ip) });
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] PaginationQuery pagination, Guid? userId = null, Guid? fineId = null)
    {
        var scope = ReaderScope(userId);
        var query = db.Payments.AsNoTracking().Where(x => !scope.HasValue || x.Fine.BorrowingDetail.Borrowing.UserId == scope);
        if (fineId.HasValue) query = query.Where(x => x.FineId == fineId);
        var totalCount = await query.CountAsync();
        var items = await query.OrderByDescending(x => x.PaymentDate).ThenBy(x => x.Id)
            .Skip((pagination.PageNumber - 1) * pagination.PageSize).Take(pagination.PageSize)
            .Select(x => new PaymentResponse
            {
                Id = x.Id, FineId = x.FineId, UserId = x.Fine.BorrowingDetail.Borrowing.UserId,
                BorrowerName = x.Fine.BorrowingDetail.Borrowing.User!.FullName,
                BorrowerCode = x.Fine.BorrowingDetail.Borrowing.User!.UserCode,
                FineType = x.Fine.FineType, BookTitle = x.Fine.BorrowingDetail.BookCopy.Book!.Title,
                CopyCode = x.Fine.BorrowingDetail.BookCopy.CopyCode, Amount = x.Amount,
                PaymentDate = x.PaymentDate, PaymentMethod = x.PaymentMethod,
                TransactionCode = x.TransactionCode, Status = x.Status, Note = x.Note
            }).ToListAsync();
        return Ok(PaginationResult.Create(items, totalCount, pagination));
    }
    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var scope = ReaderScope();
        return Ok(await db.Payments.AsNoTracking().SingleOrDefaultAsync(x => x.Id == id &&
            (!scope.HasValue || x.Fine.BorrowingDetail.Borrowing.UserId == scope)) ?? throw new KeyNotFoundException("Payment not found."));
    }
    [HttpPost, Authorize(Roles = "Admin,Librarian")]
    public async Task<IActionResult> Create(PaymentRequest request)
    {
        var payment = await service.Pay(request);
        return CreatedAtAction(nameof(GetById), new { id = payment.Id }, payment);
    }
    [HttpPost("{id:guid}/void"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> Void(Guid id, ReasonRequest request) { await service.VoidPayment(id, request.Reason); return NoContent(); }
}

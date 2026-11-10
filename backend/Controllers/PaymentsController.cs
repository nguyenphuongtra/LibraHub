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
public class PaymentsController(ApplicationDbContext db, FinanceService service) : FinanceControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] PaginationQuery pagination, Guid? userId = null, Guid? fineId = null)
    {
        var scope = ReaderScope(userId);
        var query = db.Payments.AsNoTracking().Where(x => !scope.HasValue || x.Fine.BorrowingDetail.Borrowing.UserId == scope);
        if (fineId.HasValue) query = query.Where(x => x.FineId == fineId);
        var totalCount = await query.CountAsync();
        var items = await query.OrderByDescending(x => x.PaymentDate).ThenBy(x => x.Id)
            .Skip((pagination.PageNumber - 1) * pagination.PageSize).Take(pagination.PageSize).ToListAsync();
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

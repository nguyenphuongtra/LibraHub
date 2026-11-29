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
public class FinesController(FinanceService service, ApplicationDbContext db) : FinanceControllerBase
{
    [HttpGet("my-overdue"), Authorize(Roles = "Member")]
    public async Task<IActionResult> GetMyOverdue()
    {
        var userId = ReaderScope()!.Value;
        var today = LibraryBusinessDate.Today();
        var rows = await db.BorrowingDetails.AsNoTracking()
            .Where(detail => detail.Borrowing.UserId == userId && detail.ReturnDate == null && detail.DueDate < today)
            .Select(detail => new
            {
                detail.BorrowingId,
                BorrowingDetailId = detail.Id,
                BookTitle = detail.BookCopy.Book!.Title,
                detail.BookCopy.CopyCode,
                detail.DueDate,
                MembershipId = detail.Borrowing.MembershipId ?? detail.Borrowing.User!.MembershipId
            }).ToListAsync();
        var membershipIds = rows.Where(row => row.MembershipId.HasValue).Select(row => row.MembershipId!.Value).Distinct().ToList();
        var policies = await db.FinePolicies.AsNoTracking().Where(policy => membershipIds.Contains(policy.MembershipId) && policy.FineType == "Overdue" &&
            policy.Status && policy.DeletedAt == null && policy.EffectiveFrom <= today && (policy.EffectiveTo == null || policy.EffectiveTo >= today)).ToListAsync();
        var items = rows.Select(row =>
        {
            var days = Math.Max(0, today.DayNumber - row.DueDate.DayNumber);
            var policy = row.MembershipId.HasValue ? policies.SingleOrDefault(x => x.MembershipId == row.MembershipId.Value) : null;
            return new MyOverdueCopyResponse
            {
                BorrowingId = row.BorrowingId,
                BorrowingDetailId = row.BorrowingDetailId,
                BookTitle = row.BookTitle,
                CopyCode = row.CopyCode,
                DueDate = row.DueDate,
                OverdueDays = days,
                EstimatedAmount = policy == null ? null : policy.FixedAmount + policy.AmountPerDay * days
            };
        }).OrderByDescending(item => item.OverdueDays).ToList();
        return Ok(items);
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] PaginationQuery pagination, Guid? userId = null,
        Guid? borrowingDetailId = null, string? status = null)
    {
        var query = service.FineQuery(ReaderScope(userId));
        if (borrowingDetailId.HasValue) query = query.Where(x => x.BorrowingDetailId == borrowingDetailId);
        if (status != null) query = query.Where(x => x.Status == status);
        var total = await query.CountAsync();
        var items = await query.OrderByDescending(x => x.CreatedAt).ThenBy(x => x.Id)
            .Skip((pagination.PageNumber - 1) * pagination.PageSize).Take(pagination.PageSize).ToListAsync();
        return Ok(PaginationResult.Create(items.Select(FinanceService.Map), total, pagination));
    }
    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id) => Ok(FinanceService.Map(await service.FineQuery(ReaderScope()).SingleOrDefaultAsync(x => x.Id == id)
        ?? throw new KeyNotFoundException("Fine not found.")));
    [HttpPost, Authorize(Roles = "Admin,Librarian")]
    public async Task<IActionResult> Create(FineRequest request)
    {
        var fine = await service.SaveFine(null, request);
        return CreatedAtAction(nameof(GetById), new { id = fine.Id }, fine);
    }
    [HttpPut("{id:guid}"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> Update(Guid id, FineRequest request) => Ok(await service.SaveFine(id, request));
    [HttpPost("{id:guid}/waive"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> Waive(Guid id, ReasonRequest request) { await service.WaiveOrDelete(id, request.Reason, false); return NoContent(); }
    [HttpDelete("{id:guid}"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(Guid id, ReasonRequest request) { await service.WaiveOrDelete(id, request.Reason, true); return NoContent(); }
}

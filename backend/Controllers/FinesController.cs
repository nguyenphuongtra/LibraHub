using System.Security.Claims;
using LibraryManagementSystem_BE.Data;
using LibraryManagementSystem_BE.DTOs.Finance;
using LibraryManagementSystem_BE.Services.Finance;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem_BE.Controllers;

[Route("api/[controller]")]
public class FinesController(FinanceService service) : FinanceControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll(Guid? userId = null, Guid? borrowingDetailId = null, string? status = null, int page = 1, int pageSize = 20)
    {
        ValidatePage(page, pageSize);
        var query = service.FineQuery(ReaderScope(userId));
        if (borrowingDetailId.HasValue) query = query.Where(x => x.BorrowingDetailId == borrowingDetailId);
        if (status != null) query = query.Where(x => x.Status == status);
        var total = await query.CountAsync();
        var items = await query.OrderByDescending(x => x.CreatedAt).ThenBy(x => x.Id).Skip((page - 1) * pageSize).Take(pageSize).ToListAsync();
        return Ok(new { total, page, pageSize, items = items.Select(FinanceService.Map) });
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

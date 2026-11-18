using LibraryManagementSystem_BE.DTOs.Common;
using LibraryManagementSystem_BE.Services.Finance;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem_BE.Controllers;

[Route("api/[controller]")]
public class FineAssessmentsController(FinanceService service) : FinanceControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] PaginationQuery pagination,
        Guid? userId = null, string? status = null, Guid? borrowingDetailId = null)
    {
        var query = service.AssessmentQuery(ReaderScope(userId));
        if (status != null) query = query.Where(x => x.Status == status);
        if (borrowingDetailId.HasValue) query = query.Where(x => x.BorrowingDetailId == borrowingDetailId);
        var total = await query.CountAsync();
        var items = await query.OrderBy(x => x.CreatedAt).ThenBy(x => x.Id)
            .Skip((pagination.PageNumber - 1) * pagination.PageSize).Take(pagination.PageSize).ToListAsync();
        return Ok(PaginationResult.Create(items, total, pagination));
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id) => Ok(await service.AssessmentQuery(ReaderScope())
        .SingleOrDefaultAsync(x => x.Id == id) ?? throw new KeyNotFoundException("Fine assessment not found."));

    [HttpPost("{id:guid}/resolve"), Authorize(Roles = "Admin,Librarian")]
    public async Task<IActionResult> Resolve(Guid id, [FromQuery] Guid? membershipId = null) =>
        Ok(await service.ResolveAssessment(id, membershipId));
}

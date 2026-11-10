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
[Authorize(Roles = "Admin,Librarian")]
public class FinePoliciesController(ApplicationDbContext db, PolicyService service) : FinanceControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] PaginationQuery pagination, Guid? membershipId = null, bool? status = null, string? fineType = null)
    {
        var query = db.FinePolicies.AsNoTracking().Where(x => x.DeletedAt == null);
        if (membershipId.HasValue) query = query.Where(x => x.MembershipId == membershipId);
        if (status.HasValue) query = query.Where(x => x.Status == status);
        if (fineType != null) query = query.Where(x => x.FineType == fineType);
        var totalCount = await query.CountAsync();
        var items = await query.OrderByDescending(x => x.EffectiveFrom).ThenBy(x => x.Id)
            .Skip((pagination.PageNumber - 1) * pagination.PageSize).Take(pagination.PageSize).ToListAsync();
        return Ok(PaginationResult.Create(items, totalCount, pagination));
    }
    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id) => Ok(await db.FinePolicies.AsNoTracking().SingleOrDefaultAsync(x => x.Id == id && x.DeletedAt == null)
        ?? throw new KeyNotFoundException("Policy not found."));
    [HttpPost, Authorize(Roles = "Admin")]
    public async Task<IActionResult> Create(FinePolicyRequest request)
    {
        var entity = await service.SaveFinePolicy(null, request);
        return CreatedAtAction(nameof(GetById), new { id = entity.Id }, entity);
    }
    [HttpPut("{id:guid}"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> Update(Guid id, FinePolicyRequest request) => Ok(await service.SaveFinePolicy(id, request));
    [HttpDelete("{id:guid}"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(Guid id) { await service.DeletePolicy(id, true); return NoContent(); }
}

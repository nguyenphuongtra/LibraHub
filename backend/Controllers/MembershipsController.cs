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
public class MembershipsController(ApplicationDbContext db, PolicyService service) : FinanceControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] PaginationQuery pagination)
    {
        var query = db.Memberships.AsNoTracking().Where(x => x.DeletedAt == null);
        var totalCount = await query.CountAsync();
        var items = await query.OrderBy(x => x.Name).ThenBy(x => x.Id)
            .Skip((pagination.PageNumber - 1) * pagination.PageSize).Take(pagination.PageSize).ToListAsync();
        return Ok(PaginationResult.Create(items, totalCount, pagination));
    }
    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id) => Ok(await db.Memberships.AsNoTracking().SingleOrDefaultAsync(x => x.Id == id && x.DeletedAt == null)
        ?? throw new KeyNotFoundException("Membership not found."));
    [HttpPost, Authorize(Roles = "Admin")]
    public async Task<IActionResult> Create(MembershipRequest request)
    {
        var entity = await service.SaveMembership(null, request);
        return CreatedAtAction(nameof(GetById), new { id = entity.Id }, entity);
    }
    [HttpPut("{id:guid}"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> Update(Guid id, MembershipRequest request) => Ok(await service.SaveMembership(id, request));
    [HttpDelete("{id:guid}"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(Guid id) { await service.DeleteMembership(id); return NoContent(); }
    [HttpPut("users/{userId:guid}"), Authorize(Roles = "Admin,Librarian")]
    public async Task<IActionResult> Assign(Guid userId, AssignMembershipRequest request)
    {
        await service.AssignMembership(userId, request.MembershipId); return NoContent();
    }
}

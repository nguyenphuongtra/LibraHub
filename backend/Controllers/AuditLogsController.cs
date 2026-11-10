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
[Authorize(Roles = "Admin")]
public class AuditLogsController(ApplicationDbContext db) : FinanceControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] PaginationQuery pagination, Guid? userId = null,
        string? entityName = null, Guid? entityId = null, string? action = null, DateTime? from = null, DateTime? to = null)
    {
        if (from.HasValue && to.HasValue && from > to) throw new ArgumentException("Invalid time range.");
        var query = db.AuditLogs.AsNoTracking().AsQueryable();
        if (userId.HasValue) query = query.Where(x => x.UserId == userId);
        if (entityName != null) query = query.Where(x => x.EntityName == entityName);
        if (entityId.HasValue) query = query.Where(x => x.EntityId == entityId);
        if (action != null) query = query.Where(x => x.Action == action);
        if (from.HasValue) query = query.Where(x => x.Timestamp >= from);
        if (to.HasValue) query = query.Where(x => x.Timestamp <= to);
        var totalCount = await query.CountAsync();
        var items = await query.OrderByDescending(x => x.Timestamp).ThenBy(x => x.Id)
            .Skip((pagination.PageNumber - 1) * pagination.PageSize).Take(pagination.PageSize).ToListAsync();
        return Ok(PaginationResult.Create(items, totalCount, pagination));
    }
    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id) => Ok(await db.AuditLogs.AsNoTracking().SingleOrDefaultAsync(x => x.Id == id)
        ?? throw new KeyNotFoundException("Audit log not found."));
}

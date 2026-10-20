using System.Security.Claims;
using LibraryManagementSystem_BE.Data;
using LibraryManagementSystem_BE.DTOs.Finance;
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
    public async Task<IActionResult> GetAll(Guid? userId = null, string? entityName = null, Guid? entityId = null,
        string? action = null, DateTime? from = null, DateTime? to = null, int page = 1, int pageSize = 20)
    {
        ValidatePage(page, pageSize);
        if (from.HasValue && to.HasValue && from > to) throw new ArgumentException("Invalid time range.");
        var query = db.AuditLogs.AsNoTracking().AsQueryable();
        if (userId.HasValue) query = query.Where(x => x.UserId == userId);
        if (entityName != null) query = query.Where(x => x.EntityName == entityName);
        if (entityId.HasValue) query = query.Where(x => x.EntityId == entityId);
        if (action != null) query = query.Where(x => x.Action == action);
        if (from.HasValue) query = query.Where(x => x.Timestamp >= from);
        if (to.HasValue) query = query.Where(x => x.Timestamp <= to);
        return Ok(new
        {
            total = await query.CountAsync(),
            page,
            pageSize,
            items = await query.OrderByDescending(x => x.Timestamp).ThenBy(x => x.Id).Skip((page - 1) * pageSize).Take(pageSize).ToListAsync()
        });
    }
    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id) => Ok(await db.AuditLogs.AsNoTracking().SingleOrDefaultAsync(x => x.Id == id)
        ?? throw new KeyNotFoundException("Audit log not found."));
}

using LibraryManagementSystem_BE.Data;
using LibraryManagementSystem_BE.DTOs.Common;
using LibraryManagementSystem_BE.Models;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem_BE.Repositories.AuditLogs;

public sealed class AuditLogRepository(ApplicationDbContext db) : IAuditLogRepository
{
    public async Task<(List<AuditLog> Items, int TotalCount)> GetPageAsync(
        PaginationQuery pagination, Guid? userId, string? entityName, Guid? entityId,
        string? action, DateTime? from, DateTime? to, CancellationToken cancellationToken)
    {
        var query = db.AuditLogs.AsNoTracking().AsQueryable();
        if (userId.HasValue) query = query.Where(log => log.UserId == userId);
        if (entityName != null) query = query.Where(log => log.EntityName == entityName);
        if (entityId.HasValue) query = query.Where(log => log.EntityId == entityId);
        if (action != null) query = query.Where(log => log.Action == action);
        if (from.HasValue) query = query.Where(log => log.Timestamp >= from);
        if (to.HasValue) query = query.Where(log => log.Timestamp <= to);

        var totalCount = await query.CountAsync(cancellationToken);
        var items = await query.OrderByDescending(log => log.Timestamp).ThenBy(log => log.Id)
            .Skip((pagination.PageNumber - 1) * pagination.PageSize).Take(pagination.PageSize)
            .ToListAsync(cancellationToken);
        return (items, totalCount);
    }

    public Task<AuditLog?> GetByIdAsync(Guid id, CancellationToken cancellationToken) =>
        db.AuditLogs.AsNoTracking().SingleOrDefaultAsync(log => log.Id == id, cancellationToken);
}
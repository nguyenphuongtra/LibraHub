using LibraryManagementSystem_BE.DTOs.Common;
using LibraryManagementSystem_BE.Models;
using LibraryManagementSystem_BE.Repositories.AuditLogs;

namespace LibraryManagementSystem_BE.Services.AuditLogs;

public sealed class AuditLogService(IAuditLogRepository repository) : IAuditLogService
{
    public async Task<PagedResult<AuditLog>> GetAllAsync(
        PaginationQuery pagination, Guid? userId, string? entityName, Guid? entityId,
        string? action, DateTime? from, DateTime? to, CancellationToken cancellationToken)
    {
        if (from.HasValue && to.HasValue && from > to)
            throw new ArgumentException("Invalid time range.");

        var (items, totalCount) = await repository.GetPageAsync(
            pagination, userId, entityName, entityId, action, from, to, cancellationToken);
        return PaginationResult.Create(items, totalCount, pagination);
    }

    public async Task<AuditLog> GetByIdAsync(Guid id, CancellationToken cancellationToken) =>
        await repository.GetByIdAsync(id, cancellationToken)
        ?? throw new KeyNotFoundException("Audit log not found.");
}
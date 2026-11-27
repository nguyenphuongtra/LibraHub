using LibraryManagementSystem_BE.DTOs.Common;
using LibraryManagementSystem_BE.Models;

namespace LibraryManagementSystem_BE.Repositories.AuditLogs;

public interface IAuditLogRepository
{
    Task<(List<AuditLog> Items, int TotalCount)> GetPageAsync(
        PaginationQuery pagination, Guid? userId, string? entityName, Guid? entityId,
        string? action, DateTime? from, DateTime? to, CancellationToken cancellationToken);
    Task<AuditLog?> GetByIdAsync(Guid id, CancellationToken cancellationToken);
}
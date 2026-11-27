using LibraryManagementSystem_BE.DTOs.Common;
using LibraryManagementSystem_BE.Models;

namespace LibraryManagementSystem_BE.Services.AuditLogs;

public interface IAuditLogService
{
    Task<PagedResult<AuditLog>> GetAllAsync(
        PaginationQuery pagination, Guid? userId, string? entityName, Guid? entityId,
        string? action, DateTime? from, DateTime? to, CancellationToken cancellationToken);
    Task<AuditLog> GetByIdAsync(Guid id, CancellationToken cancellationToken);
}
using LibraryManagementSystem_BE.Data;
using LibraryManagementSystem_BE.DTOs.BookCopies;
using LibraryManagementSystem_BE.Models;
using LibraryManagementSystem_BE.Repositories;
using Microsoft.EntityFrameworkCore;
using Microsoft.Data.SqlClient;

namespace LibraryManagementSystem_BE.Services;

public class BookCopiesService(IBookCopiesRepository repository, ApplicationDbContext context, ReservationQueue queue) : IBookCopiesService
{
    public async Task<(IEnumerable<BookCopyResponseDto> Items, int Total)> GetAllAsync(
        Guid? bookId = null, string? keyword = null, string? status = null, Guid? locationId = null,
        int page = 1, int pageSize = 20)
    {
        var (entities, total) = await repository.GetAllAsync(bookId, keyword, status, locationId, page, pageSize);
        return (entities.Select(MapToResponseDto), total);
    }

    public async Task<BookCopyResponseDto?> GetByIdAsync(Guid id)
    {
        var entity = await repository.GetByIdAsync(id);
        return entity == null ? null : MapToResponseDto(entity);
    }

    public async Task<BookCopyResponseDto> CreateAsync(BookCopyCreateDto dto)
    {
        await using var transaction = await context.Database.BeginTransactionAsync();
        await queue.LockAsync();

        var book = await context.Books.SingleOrDefaultAsync(item => item.Id == dto.BookId && item.DeletedAt == null)
            ?? throw new ArgumentException("Book not found or inactive.");
        var location = dto.LocationId.HasValue
            ? await context.Locations.SingleOrDefaultAsync(item => item.Id == dto.LocationId.Value && item.DeletedAt == null && item.Status)
                ?? throw new ArgumentException("Location not found or inactive.")
            : null;
        if (dto.Price < 0) throw new ArgumentException("Price cannot be negative.");

        var status = dto.Status?.Trim() ?? "Available";
        var condition = dto.Condition?.Trim() ?? "New";
        ValidateState(status, condition);
        var copyCode = NormalizeCopyCode(dto.CopyCode);
        if (copyCode != null) await EnsureCopyCodeAvailableAsync(copyCode);

        if (dto.ImportDetailId.HasValue && !await context.ImportDetails.AnyAsync(detail =>
                detail.Id == dto.ImportDetailId.Value && detail.BookId == dto.BookId && detail.DeletedAt == null &&
                detail.ImportReceipt != null && detail.ImportReceipt.DeletedAt == null))
            throw new ArgumentException("Import detail does not exist for this book.");

        var entity = new BookCopies
        {
            Id = Guid.NewGuid(),
            BookId = dto.BookId,
            Book = book,
            ImportDetailId = dto.ImportDetailId,
            CopyCode = copyCode ?? await GenerateCopyCodeAsync(book),
            LocationId = dto.LocationId,
            Location = location,
            Status = status,
            Condition = condition,
            AcquisitionDate = dto.AcquisitionDate,
            Price = dto.Price,
            CreatedAt = DateTime.UtcNow
        };

        await SaveCopyWithCodeRetryAsync(entity, book, dto.CopyCode == null);
        await queue.ProcessAsync(entity.BookId);
        await transaction.CommitAsync();
        return MapToResponseDto(entity);
    }

    public async Task<BookCopyResponseDto> UpdateAsync(Guid id, BookCopyUpdateDto dto)
    {
        await using var transaction = await context.Database.BeginTransactionAsync();
        await queue.LockAsync();
        var entity = await repository.GetByIdAsync(id)
            ?? throw new KeyNotFoundException("Book copy not found.");

        if (entity.Status is "Borrowed" or "Reserved" ||
            await context.BorrowingDetails.AnyAsync(detail => detail.BookCopyId == id && detail.ReturnDate == null) ||
            await context.Reservations.AnyAsync(reservation => reservation.BookCopyId == id &&
                reservation.DeletedAt == null && reservation.Status == "ReadyForPickup"))
            throw new InvalidOperationException("Return or release this copy before editing it.");

        var status = dto.Status?.Trim() ?? entity.Status;
        var condition = dto.Condition?.Trim() ?? entity.Condition;
        ValidateState(status ?? "", condition);

        if (dto.CopyCode != null)
        {
            var copyCode = NormalizeCopyCode(dto.CopyCode);
            await EnsureCopyCodeAvailableAsync(copyCode, id);
            entity.CopyCode = copyCode!;
        }
        if (dto.LocationId.HasValue)
        {
            var location = await context.Locations.SingleOrDefaultAsync(item =>
                item.Id == dto.LocationId.Value && item.DeletedAt == null && item.Status)
                ?? throw new ArgumentException("Location not found or inactive.");
            entity.LocationId = location.Id;
            entity.Location = location;
        }
        if (dto.Status != null) entity.Status = status;
        if (dto.Condition != null) entity.Condition = condition;
        if (dto.Price.HasValue)
        {
            if (dto.Price.Value < 0) throw new ArgumentException("Price cannot be negative.");
            entity.Price = dto.Price.Value;
        }

        entity.UpdatedAt = DateTime.UtcNow;
        await repository.UpdateAsync(entity);
        await repository.SaveChangesAsync();
        await queue.ProcessAsync(entity.BookId);
        await transaction.CommitAsync();
        return MapToResponseDto(entity);
    }

    public async Task DeleteAsync(Guid id)
    {
        await using var transaction = await context.Database.BeginTransactionAsync();
        await queue.LockAsync();
        var entity = await repository.GetByIdAsync(id)
            ?? throw new KeyNotFoundException("Book copy not found.");

        if (entity.Status is "Borrowed" or "Reserved" ||
            await context.BorrowingDetails.AnyAsync(detail => detail.BookCopyId == id) ||
            await context.Reservations.AnyAsync(reservation => reservation.BookCopyId == id))
            throw new InvalidOperationException("Cannot remove a copy referenced by circulation or reservation history.");

        entity.DeletedAt = DateTime.UtcNow;
        await repository.UpdateAsync(entity);
        await repository.SaveChangesAsync();
        await queue.ProcessAsync(entity.BookId);
        await transaction.CommitAsync();
    }

    private async Task EnsureCopyCodeAvailableAsync(string? copyCode, Guid? excludedId = null)
    {
        if (copyCode == null) throw new ArgumentException("Copy code is required.");
        if (await context.BookCopies.AnyAsync(copy =>
                copy.CopyCode == copyCode && (!excludedId.HasValue || copy.Id != excludedId.Value)))
            throw new InvalidOperationException($"Book copy code '{copyCode}' already exists.");
    }

    private async Task SaveCopyWithCodeRetryAsync(BookCopies entity, Book book, bool generated)
    {
        for (var attempt = 0; ; attempt++)
        {
            try
            {
                await repository.AddAsync(entity);
                await repository.SaveChangesAsync();
                return;
            }
            catch (DbUpdateException ex) when (generated && attempt < 4 && IsCopyCodeUniqueViolation(ex))
            {
                context.Entry(entity).State = EntityState.Detached;
                entity.CopyCode = await GenerateCopyCodeAsync(book);
            }
        }
    }

    private async Task<string> GenerateCopyCodeAsync(Book book)
    {
        var prefix = new string(book.ISBN.Where(char.IsLetterOrDigit).ToArray());
        prefix = prefix.Length > 8 ? prefix[^8..] : prefix;
        if (string.IsNullOrWhiteSpace(prefix)) prefix = "BOOK";
        var codes = await context.BookCopies.AsNoTracking()
            .Where(copy => copy.CopyCode != null && copy.CopyCode.StartsWith($"{prefix}-"))
            .Select(copy => copy.CopyCode!)
            .ToListAsync();
        var next = codes.Select(code => int.TryParse(code[(code.LastIndexOf('-') + 1)..], out var value) ? value : 0)
            .DefaultIfEmpty(0).Max() + 1;
        return $"{prefix}-{next:D5}";
    }

    private static bool IsCopyCodeUniqueViolation(DbUpdateException ex)
        => ex.InnerException is SqlException sql && sql.Number is 2601 or 2627;

    private static string? NormalizeCopyCode(string? copyCode)
    {
        var normalized = copyCode?.Trim();
        return string.IsNullOrEmpty(normalized) ? null : normalized;
    }

    private static void ValidateState(string status, string? condition)
    {
        if (status is "Borrowed" or "Reserved")
            throw new InvalidOperationException("Borrowed and Reserved states are managed by checkout and reservations.");
        if (status is not ("Available" or "Damaged" or "Lost"))
            throw new ArgumentException("Status must be Available, Damaged, or Lost.");
        if (condition is not ("New" or "Good" or "Worn" or "Damaged" or "Lost"))
            throw new ArgumentException("Condition is not supported.");
        if ((status == "Damaged") != (condition == "Damaged") || (status == "Lost") != (condition == "Lost"))
            throw new ArgumentException("Damaged or lost condition must use the matching inventory status.");
    }

    private static BookCopyResponseDto MapToResponseDto(BookCopies copy) => new()
    {
        Id = copy.Id,
        BookId = copy.BookId,
        BookTitle = copy.Book?.Title,
        ImportDetailId = copy.ImportDetailId,
        CopyCode = copy.CopyCode,
        LocationId = copy.LocationId,
        LocationCode = copy.Location?.Code,
        Status = copy.Status,
        Condition = copy.Condition,
        AcquisitionDate = copy.AcquisitionDate,
        Price = copy.Price,
        CreatedAt = copy.CreatedAt,
        UpdatedAt = copy.UpdatedAt
    };
}

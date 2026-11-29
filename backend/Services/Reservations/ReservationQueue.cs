using LibraryManagementSystem_BE.Data;
using LibraryManagementSystem_BE.Models;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem_BE.Services;

// All queue, checkout, return and copy mutations acquire this transaction-owned SQL lock
// before reading state. A database lock also coordinates separate application instances.
public sealed class ReservationQueue(ApplicationDbContext context, IConfiguration configuration)
{
    public async Task LockAsync(int timeoutMilliseconds = 10000)
    {
        if (context.Database.CurrentTransaction == null)
            throw new InvalidOperationException("Queue operations require a transaction.");
        if (timeoutMilliseconds < 0) throw new ArgumentOutOfRangeException(nameof(timeoutMilliseconds));
        await context.Database.ExecuteSqlInterpolatedAsync($"""
            DECLARE @result int;
            EXEC @result = sys.sp_getapplock @Resource = 'LibraHub.ReservationInventory',
                @LockMode = 'Exclusive', @LockOwner = 'Transaction', @LockTimeout = {timeoutMilliseconds};
            IF @result < 0 THROW 51000, 'Inventory is busy. Please retry.', 1;
            """);
    }

    public async Task ReleaseAsync(Reservation reservation, string status)
    {
        if (reservation.BookCopyId.HasValue)
        {
            var copy = await context.BookCopies.FindAsync(reservation.BookCopyId.Value);
            if (copy?.Status == "Reserved")
            {
                copy.Status = copy.Condition is "Damaged" or "Lost" ? copy.Condition : "Available";
                copy.UpdatedAt = DateTime.UtcNow;
            }
        }
        reservation.Status = status;
        reservation.QueuePosition = null;
        reservation.UpdatedAt = DateTime.UtcNow;
    }

    // Caller owns the transaction and lock; saves here remain part of that transaction.
    public async Task ProcessAsync(Guid bookId)
    {
        var now = DateTime.UtcNow;
        var active = await context.Reservations.Where(r => r.BookId == bookId && r.DeletedAt == null &&
            (r.Status == "Waiting" || r.Status == "ReadyForPickup"))
            .Include(r => r.User).OrderBy(r => r.QueuePosition).ThenBy(r => r.ReservationDate).ThenBy(r => r.Id).ToListAsync();
        foreach (var r in active)
        {
            if (r.User == null || r.User.DeletedAt != null || r.User.Status != UserStatus.Active)
                await ReleaseAsync(r, "Cancelled");
            else if (r.Status == "ReadyForPickup" && r.PickupExpiresAt <= now)
                await ReleaseAsync(r, "Expired");
        }
        // Release filtered unique keys before assigning their copies to the next members.
        await context.SaveChangesAsync();
        if (!await context.Books.AnyAsync(b => b.Id == bookId && b.DeletedAt == null && b.Status == "Active")) return;
        var copies = await context.BookCopies.Where(c => c.BookId == bookId && c.DeletedAt == null && c.Status == "Available" &&
            c.Condition != "Damaged" && c.Condition != "Lost" &&
            !context.BorrowingDetails.Any(d => d.BookCopyId == c.Id && d.ReturnDate == null))
            .OrderBy(c => c.Id).ToListAsync();
        var hours = configuration.GetValue<int?>("Reservations:PickupHoldHours") ?? 48;
        if (hours <= 0) throw new InvalidOperationException("Reservations:PickupHoldHours must be positive.");
        var waiting = active.Where(r => r.Status == "Waiting").ToList();
        for (var i = 0; i < Math.Min(copies.Count, waiting.Count); i++)
        {
            var r = waiting[i];
            var copy = copies[i];
            r.Status = "ReadyForPickup";
            r.QueuePosition = null;
            r.BookCopyId = copy.Id;
            r.PickupExpiresAt = now.AddHours(hours);
            r.ExpiredDate = DateOnly.FromDateTime(r.PickupExpiresAt.Value);
            r.UpdatedAt = now;
            copy.Status = "Reserved";
            copy.UpdatedAt = now;
            context.Notifications.Add(new Notification
            {
                Id = Guid.NewGuid(), UserId = r.UserId, Type = "ReservationReady",
                Title = "Sách đặt trước đã sẵn sàng",
                Content = $"Lượt đặt trước {r.Id}: bản sách {copy.CopyCode ?? copy.Id.ToString()} được giữ đến {r.PickupExpiresAt:yyyy-MM-dd HH:mm} UTC.",
                CreatedAt = now
            });
        }
        await context.SaveChangesAsync();
    }
}

public sealed class ReservationExpiryWorker(IServiceScopeFactory scopeFactory, ILogger<ReservationExpiryWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(30));
        do
        {
            try
            {
                using var scope = scopeFactory.CreateScope();
                var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
                var queue = scope.ServiceProvider.GetRequiredService<ReservationQueue>();
                var bookIds = await context.Reservations.Where(r => r.DeletedAt == null &&
                    (r.Status == "Waiting" || r.Status == "ReadyForPickup"))
                    .Select(r => r.BookId).Distinct().ToListAsync(stoppingToken);
                foreach (var bookId in bookIds)
                {
                    await using var transaction = await context.Database.BeginTransactionAsync(stoppingToken);
                    await queue.LockAsync();
                    await queue.ProcessAsync(bookId);
                    await transaction.CommitAsync(stoppingToken);
                    context.ChangeTracker.Clear();
                }
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { break; }
            catch (Exception ex) { logger.LogError(ex, "Failed to process reservation queues; will retry."); }
        } while (await timer.WaitForNextTickAsync(stoppingToken));
    }
}

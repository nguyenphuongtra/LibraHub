using System.Security.Claims;
using System.Text.Json;
using LibraryManagementSystem_BE.Models;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem_BE.Data
{
    public class ApplicationDbContext : DbContext
    {
        private readonly IHttpContextAccessor? _httpContextAccessor;
        public DbSet<Membership> Memberships => Set<Membership>();
        public DbSet<BorrowingPolicy> BorrowingPolicies => Set<BorrowingPolicy>();
        public DbSet<FinePolicy> FinePolicies => Set<FinePolicy>();
        public DbSet<FineAssessment> FineAssessments => Set<FineAssessment>();
        public DbSet<Fine> Fines => Set<Fine>();
        public DbSet<Payment> Payments => Set<Payment>();
        public DbSet<VnPayReturnIntent> VnPayReturnIntents => Set<VnPayReturnIntent>();
        public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options, IHttpContextAccessor? httpContextAccessor = null)
            : base(options)
        {
            _httpContextAccessor = httpContextAccessor;
        }

        public DbSet<User> Users => Set<User>();
        public DbSet<Role> Roles => Set<Role>();
        public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
        public DbSet<PasswordResetToken> PasswordResetTokens => Set<PasswordResetToken>();
        public DbSet<Author> Authors => Set<Author>();
        public DbSet<Publisher> Publishers => Set<Publisher>();
        public DbSet<Category> Categories => Set<Category>();
        public DbSet<Supplier> Suppliers => Set<Supplier>();
        public DbSet<Location> Locations => Set<Location>();
        public DbSet<ImportReceipt> ImportReceipts => Set<ImportReceipt>();
        public DbSet<Book> Books => Set<Book>();
        public DbSet<BookAuthor> BookAuthors => Set<BookAuthor>();
        public DbSet<Review> Reviews => Set<Review>();
        public DbSet<Reservation> Reservations => Set<Reservation>();
        public DbSet<BookCopies> BookCopies => Set<BookCopies>();
        public DbSet<Borrowing> Borrowings => Set<Borrowing>();

        public DbSet<ImportDetail> ImportDetails => Set<ImportDetail>();
        public DbSet<Notification> Notifications => Set<Notification>();

        public DbSet<LibraryManagementSystem_BE.Models.File> Files => Set<LibraryManagementSystem_BE.Models.File>();

        public DbSet<RenewalRequest> RenewalRequests => Set<RenewalRequest>();
        public DbSet<BorrowingDetail> BorrowingDetails => Set<BorrowingDetail>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);
            ConfigureFinance(modelBuilder);
            modelBuilder.Entity<User>()
                .HasIndex(u => u.GoogleSubjectId)
                .IsUnique()
                .HasFilter("[GoogleSubjectId] IS NOT NULL");
            modelBuilder.Entity<RenewalRequest>().HasOne(r => r.BorrowingDetail).WithMany()
                .HasForeignKey(r => r.BorrowingDetailId).OnDelete(DeleteBehavior.Restrict);
            modelBuilder.Entity<RenewalRequest>().HasOne<User>().WithMany()
                .HasForeignKey(r => r.ReviewedBy).OnDelete(DeleteBehavior.Restrict);
            modelBuilder.Entity<RenewalRequest>().HasIndex(r => r.BorrowingDetailId).IsUnique()
                .HasFilter("[Status] = 'Pending'");
            modelBuilder.Entity<RenewalRequest>().HasIndex(r => new { r.Status, r.RequestedAt });
            modelBuilder.Entity<RenewalRequest>().ToTable(t =>
            {
                t.HasCheckConstraint("CK_RenewalRequests_Status", "[Status] IN ('Pending', 'Approved', 'Rejected')");
                t.HasCheckConstraint("CK_RenewalRequests_Dates", "[RequestedDueDate] > [OriginalDueDate]");
                t.HasCheckConstraint("CK_RenewalRequests_Review", "([Status] = 'Pending' AND [ReviewedBy] IS NULL AND [ReviewedAt] IS NULL AND [RejectionReason] IS NULL) OR ([Status] = 'Approved' AND [ReviewedBy] IS NOT NULL AND [ReviewedAt] IS NOT NULL AND [RejectionReason] IS NULL) OR ([Status] = 'Rejected' AND [ReviewedBy] IS NOT NULL AND [ReviewedAt] IS NOT NULL AND LEN(LTRIM(RTRIM([RejectionReason]))) > 0 AND [RejectionReason] IS NOT NULL)");
            });
            modelBuilder.Entity<BorrowingDetail>().ToTable(t => t.HasCheckConstraint("CK_BorrowingDetails_RenewalCount", "[RenewalCount] >= 0"));
            modelBuilder.Entity<BorrowingDetail>().HasOne(d => d.Borrowing)
                .WithMany(b => b.Details).HasForeignKey(d => d.BorrowingId).OnDelete(DeleteBehavior.Restrict);
            modelBuilder.Entity<BorrowingDetail>().HasOne(d => d.BookCopy)
                .WithMany().HasForeignKey(d => d.BookCopyId).OnDelete(DeleteBehavior.Restrict);
            modelBuilder.Entity<BorrowingDetail>().HasOne(d => d.ReturnedByUser)
                .WithMany().HasForeignKey(d => d.ReturnedBy).OnDelete(DeleteBehavior.Restrict);
            modelBuilder.Entity<BorrowingDetail>().HasIndex(d => d.BookCopyId)
                .IsUnique().HasFilter("[ReturnDate] IS NULL");
            modelBuilder.Entity<BorrowingDetail>().HasIndex(d => new { d.BorrowingId, d.BookCopyId }).IsUnique();


            modelBuilder.Entity<Author>()
                .HasIndex(a => a.Name);

            modelBuilder.Entity<Publisher>()
                .HasIndex(p => p.Name);

            modelBuilder.Entity<User>()
                .HasOne(u => u.Role)
                .WithMany(r => r.Users)
                .HasForeignKey(u => u.RoleId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<User>()
                .HasIndex(u => u.Email)
                .IsUnique();

            modelBuilder.Entity<User>()
                .HasIndex(u => u.UserCode)
                .IsUnique();

            modelBuilder.Entity<Role>()
                .HasIndex(r => r.Name)
                .IsUnique();

            modelBuilder.Entity<PasswordResetToken>().HasIndex(t => t.TokenHash).IsUnique();
            modelBuilder.Entity<PasswordResetToken>().HasOne(t => t.User).WithMany().HasForeignKey(t => t.UserId).OnDelete(DeleteBehavior.Cascade);
            modelBuilder.Entity<RefreshToken>()
                .HasIndex(token => token.TokenHash)
                .IsUnique();

            modelBuilder.Entity<RefreshToken>()
                .HasOne(token => token.User)
                .WithMany()
                .HasForeignKey(token => token.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<Category>()
                .HasIndex(c => c.Name)
                .IsUnique();

            modelBuilder.Entity<Location>()
                .HasIndex(l => l.Code)
                .IsUnique();

            modelBuilder.Entity<ImportReceipt>()
                .HasIndex(r => r.ReceiptCode)
                .IsUnique();

            modelBuilder.Entity<ImportReceipt>()
                .HasOne(r => r.Supplier)
                .WithMany()
                .HasForeignKey(r => r.SupplierId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<ImportReceipt>()
                .HasOne(r => r.CreatedByUser)
                .WithMany()
                .HasForeignKey(r => r.CreatedBy)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Book>()
                .HasIndex(b => b.ISBN)
                .IsUnique();

            modelBuilder.Entity<Book>()
                .HasOne(b => b.Category)
                .WithMany()
                .HasForeignKey(b => b.CategoryId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Book>()
                .HasOne(b => b.Publisher)
                .WithMany()
                .HasForeignKey(b => b.PublisherId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<BookAuthor>()
                .HasKey(ba => new { ba.BookId, ba.AuthorId });

            modelBuilder.Entity<BookAuthor>()
                .HasOne(ba => ba.Book)
                .WithMany(b => b.BookAuthors)
                .HasForeignKey(ba => ba.BookId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<BookAuthor>()
                .HasOne(ba => ba.Author)
                .WithMany(a => a.BookAuthors)
                .HasForeignKey(ba => ba.AuthorId)
                .OnDelete(DeleteBehavior.Restrict);
            // Review: Unique constraint - one user can only review one book once
            modelBuilder.Entity<Review>()
                .HasIndex(r => new { r.UserId, r.BookId })
                .IsUnique()
                .HasFilter("[DeletedAt] IS NULL");

            modelBuilder.Entity<Review>()
                .HasOne(r => r.User)
                .WithMany()
                .HasForeignKey(r => r.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Reservation>().HasOne(r => r.BookCopy).WithMany()
                .HasForeignKey(r => r.BookCopyId).OnDelete(DeleteBehavior.Restrict);
            modelBuilder.Entity<Reservation>().HasIndex(r => new { r.BookId, r.UserId }).IsUnique()
                .HasFilter("[DeletedAt] IS NULL AND [Status] IN ('Waiting', 'ReadyForPickup')");
            modelBuilder.Entity<Reservation>().HasIndex(r => new { r.BookId, r.QueuePosition }).IsUnique()
                .HasFilter("[DeletedAt] IS NULL AND [Status] = 'Waiting'");
            modelBuilder.Entity<Reservation>().HasIndex(r => r.BookCopyId).IsUnique()
                .HasFilter("[DeletedAt] IS NULL AND [Status] = 'ReadyForPickup' AND [BookCopyId] IS NOT NULL");
            // Reservation config
            modelBuilder.Entity<Reservation>()
                .HasOne(r => r.User)
                .WithMany()
                .HasForeignKey(r => r.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Reservation>()
                .HasOne(r => r.Book)
                .WithMany()
                .HasForeignKey(r => r.BookId)
                .OnDelete(DeleteBehavior.Restrict);

            // Borrowing config
            modelBuilder.Entity<Borrowing>()
                .HasOne(b => b.User)
                .WithMany()
                .HasForeignKey(b => b.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Borrowing>()
                .HasOne(b => b.Librarian)
                .WithMany()
                .HasForeignKey(b => b.LibrarianId)
                .OnDelete(DeleteBehavior.Restrict);

            // BookCopies config
            modelBuilder.Entity<BookCopies>()
                .HasOne(b => b.Book)
                .WithMany()
                .HasForeignKey(b => b.BookId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<BookCopies>()
                .HasOne(b => b.Location)
                .WithMany()
                .HasForeignKey(b => b.LocationId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<BookCopies>()
                .HasIndex(copy => copy.CopyCode)
                .IsUnique()
                .HasFilter("[CopyCode] IS NOT NULL");

            modelBuilder.Entity<ImportDetail>()
                .HasOne(d => d.ImportReceipt)
                .WithMany()
                .HasForeignKey(d => d.ImportReceiptId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<ImportDetail>()
                .HasOne(d => d.Book)
                .WithMany()
                .HasForeignKey(d => d.BookId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Notification>()
                .HasOne(n => n.User)
                .WithMany()
                .HasForeignKey(n => n.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<Notification>()
                .HasIndex(n => new { n.UserId, n.IsRead });
        }

        private static void ConfigureFinance(ModelBuilder b)
        {
            b.Entity<Membership>().HasIndex(x => x.Name).IsUnique().HasFilter("[DeletedAt] IS NULL");
            b.Entity<User>().HasOne(x => x.Membership).WithMany().HasForeignKey(x => x.MembershipId).OnDelete(DeleteBehavior.Restrict);
            b.Entity<Borrowing>().HasOne(x => x.Membership).WithMany().HasForeignKey(x => x.MembershipId).OnDelete(DeleteBehavior.Restrict);
            b.Entity<BorrowingPolicy>().HasOne(x => x.Membership).WithMany().HasForeignKey(x => x.MembershipId).OnDelete(DeleteBehavior.Restrict);
            b.Entity<FinePolicy>().HasOne(x => x.Membership).WithMany().HasForeignKey(x => x.MembershipId).OnDelete(DeleteBehavior.Restrict);
            b.Entity<RenewalRequest>().HasOne<FinePolicy>().WithMany().HasForeignKey(x => x.RenewalFeePolicyId).OnDelete(DeleteBehavior.Restrict);
            b.Entity<BorrowingPolicy>().HasIndex(x => new { x.MembershipId, x.EffectiveFrom, x.EffectiveTo });
            b.Entity<FinePolicy>().HasIndex(x => new { x.MembershipId, x.FineType, x.EffectiveFrom, x.EffectiveTo });
            b.Entity<FineAssessment>().HasOne(x => x.BorrowingDetail).WithMany(x => x.FineAssessments)
                .HasForeignKey(x => x.BorrowingDetailId).OnDelete(DeleteBehavior.Restrict);
            b.Entity<FineAssessment>().HasOne<Membership>().WithMany().HasForeignKey(x => x.MembershipId).OnDelete(DeleteBehavior.Restrict);
            b.Entity<FineAssessment>().HasOne<Fine>().WithMany().HasForeignKey(x => x.FineId).OnDelete(DeleteBehavior.Restrict);
            b.Entity<FineAssessment>().HasIndex(x => new { x.BorrowingDetailId, x.FineType }).IsUnique();
            b.Entity<FineAssessment>().HasIndex(x => new { x.Status, x.CreatedAt });
            b.Entity<FineAssessment>().ToTable(t =>
            {
                t.HasCheckConstraint("CK_FineAssessments_Status", "[Status] IN ('Pending', 'Assessed', 'NoCharge')");
                t.HasCheckConstraint("CK_FineAssessments_Type", "[FineType] IN ('Overdue', 'Damaged', 'Lost')");
                t.HasCheckConstraint("CK_FineAssessments_OverdueDays", "[OverdueDays] >= 0");
                t.HasCheckConstraint("CK_FineAssessments_Result", "([Status] = 'Assessed' AND [FineId] IS NOT NULL) OR ([Status] IN ('Pending', 'NoCharge') AND [FineId] IS NULL)");
            });
            b.Entity<Fine>().HasOne(x => x.BorrowingDetail).WithMany().HasForeignKey(x => x.BorrowingDetailId).OnDelete(DeleteBehavior.Restrict);
            b.Entity<Fine>().HasIndex(x => new { x.BorrowingDetailId, x.FineType }).IsUnique().HasFilter("[DeletedAt] IS NULL");
            b.Entity<Payment>().HasOne(x => x.Fine).WithMany(x => x.Payments).HasForeignKey(x => x.FineId).OnDelete(DeleteBehavior.Restrict);
            b.Entity<Payment>().HasIndex(x => x.TransactionCode).IsUnique();
            b.Entity<VnPayReturnIntent>().HasIndex(x => x.PaymentId).IsUnique();
            b.Entity<VnPayReturnIntent>().HasIndex(x => new { x.BorrowingDetailId, x.Status });
            b.Entity<VnPayReturnIntent>().HasOne<BorrowingDetail>().WithMany().HasForeignKey(x => x.BorrowingDetailId).OnDelete(DeleteBehavior.Restrict);
            b.Entity<VnPayReturnIntent>().HasOne<Payment>().WithMany().HasForeignKey(x => x.PaymentId).OnDelete(DeleteBehavior.Restrict);
            b.Entity<VnPayReturnIntent>().HasOne<User>().WithMany().HasForeignKey(x => x.LibrarianId).OnDelete(DeleteBehavior.Restrict);
            b.Entity<AuditLog>().HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
            b.Entity<AuditLog>().HasIndex(x => new { x.EntityName, x.EntityId, x.Timestamp });
            b.Entity<AuditLog>().HasIndex(x => x.Timestamp);
            b.Entity<Fine>().ToTable(t => t.HasCheckConstraint("CK_Fines_Amount", "[Amount] > 0"));
            b.Entity<Payment>().ToTable(t => t.HasCheckConstraint("CK_Payments_Amount", "[Amount] > 0"));
            b.Entity<BorrowingPolicy>().ToTable(t =>
            {
                t.HasCheckConstraint("CK_BorrowingPolicies_Limits", "[MaxBooks] > 0 AND [BorrowDays] > 0 AND [MaxRenewals] >= 0");
                t.HasCheckConstraint("CK_BorrowingPolicies_Dates", "[EffectiveTo] IS NULL OR [EffectiveTo] >= [EffectiveFrom]");
            });
            b.Entity<FinePolicy>().ToTable(t =>
            {
                t.HasCheckConstraint("CK_FinePolicies_Amounts", "[AmountPerDay] >= 0 AND [FixedAmount] >= 0");
                t.HasCheckConstraint("CK_FinePolicies_Dates", "[EffectiveTo] IS NULL OR [EffectiveTo] >= [EffectiveFrom]");
            });
        }

        private List<AuditLog> CaptureAudit()
        {
            ChangeTracker.DetectChanges();
            var http = _httpContextAccessor?.HttpContext;
            Guid? actor = Guid.TryParse(http?.User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : null;
            var logs = new List<AuditLog>();
            foreach (var entry in ChangeTracker.Entries().ToList())
            {
                if (entry.Entity is AuditLog && entry.State is EntityState.Modified or EntityState.Deleted)
                    throw new InvalidOperationException("Audit logs are immutable.");
                if (entry.State is not (EntityState.Added or EntityState.Modified or EntityState.Deleted)) continue;
                if (entry.Entity is User && (entry.State != EntityState.Modified || !entry.Property("MembershipId").IsModified)) continue;
                if (entry.Entity is not (Membership or BorrowingPolicy or FinePolicy or Fine or FineAssessment or RenewalRequest or Payment or Borrowing or BorrowingDetail or LibraryManagementSystem_BE.Models.BookCopies or User)) continue;
                var properties = entry.Properties.Where(x => x.Metadata.Name != "RowVersion" &&
                    (entry.Entity is not User || x.Metadata.Name is "Id" or "MembershipId")).ToList();
                var action = entry.State.ToString();
                if (entry.State == EntityState.Modified && entry.Metadata.FindProperty("DeletedAt") != null &&
                    entry.Property("DeletedAt").IsModified && entry.Property("DeletedAt").CurrentValue != null) action = "SoftDeleted";
                logs.Add(new AuditLog
                {
                    UserId = actor,
                    Action = action,
                    EntityName = entry.Metadata.ClrType.Name,
                    EntityId = (Guid)entry.Property("Id").CurrentValue!,
                    IPAddress = http?.Connection.RemoteIpAddress?.ToString(),
                    OldValue = entry.State == EntityState.Added ? null : JsonSerializer.Serialize(properties.ToDictionary(x => x.Metadata.Name, x => x.OriginalValue)),
                    NewValue = entry.State == EntityState.Deleted ? null : JsonSerializer.Serialize(properties.ToDictionary(x => x.Metadata.Name, x => x.CurrentValue))
                });
            }
            AuditLogs.AddRange(logs);
            return logs;
        }

        public override int SaveChanges(bool acceptAllChangesOnSuccess)
        {
            var logs = CaptureAudit();
            try { return base.SaveChanges(acceptAllChangesOnSuccess); }
            catch { foreach (var log in logs) Entry(log).State = EntityState.Detached; throw; }
        }

        public override async Task<int> SaveChangesAsync(bool acceptAllChangesOnSuccess, CancellationToken cancellationToken = default)
        {
            var logs = CaptureAudit();
            try { return await base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken); }
            catch { foreach (var log in logs) Entry(log).State = EntityState.Detached; throw; }
        }
    }
}

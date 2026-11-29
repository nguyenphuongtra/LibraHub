using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace LibraryManagementSystem_BE.Models;

public sealed class VnPayReturnIntent
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid PaymentId { get; set; }
    public Guid BorrowingDetailId { get; set; }
    public Guid LibrarianId { get; set; }
    [Required, Column(TypeName = "varchar(20)")] public string Condition { get; set; } = "Good";
    [MaxLength(500)] public string? Note { get; set; }
    [Required, MaxLength(2000)] public string FineIdsJson { get; set; } = "[]";
    [Column(TypeName = "decimal(10,2)")] public decimal Amount { get; set; }
    [Required, Column(TypeName = "varchar(20)")] public string Status { get; set; } = "Pending";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

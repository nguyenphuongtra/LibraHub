using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Text.Json.Serialization;

namespace LibraryManagementSystem_BE.Models;

public class RenewalRequest
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid BorrowingDetailId { get; set; }
    public DateOnly OriginalDueDate { get; set; }
    public DateOnly RequestedDueDate { get; set; }
    [Column(TypeName = "decimal(10,2)")] public decimal RenewalFeeAmount { get; set; }
    public Guid? RenewalFeePolicyId { get; set; }
    [Required, MaxLength(500)] public string Reason { get; set; } = "";
    [Required, MaxLength(20)] public string Status { get; set; } = "Pending";
    public DateTime RequestedAt { get; set; } = DateTime.UtcNow;
    public Guid? ReviewedBy { get; set; }
    public DateTime? ReviewedAt { get; set; }
    [MaxLength(500)] public string? RejectionReason { get; set; }
    [Timestamp] public byte[] RowVersion { get; set; } = Array.Empty<byte>();
    [JsonIgnore] public BorrowingDetail BorrowingDetail { get; set; } = null!;
}

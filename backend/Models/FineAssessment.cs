using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace LibraryManagementSystem_BE.Models;

public class FineAssessment
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid BorrowingDetailId { get; set; }
    [Required, MaxLength(20)] public string FineType { get; set; } = "";
    public Guid? MembershipId { get; set; }
    public DateOnly AssessmentDate { get; set; }
    public int OverdueDays { get; set; }
    [Required, MaxLength(20)] public string Status { get; set; } = "Pending";
    [MaxLength(255)] public string Reason { get; set; } = "";
    public Guid? FineId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
    [Timestamp] public byte[] RowVersion { get; set; } = Array.Empty<byte>();
    [JsonIgnore] public BorrowingDetail BorrowingDetail { get; set; } = null!;
}

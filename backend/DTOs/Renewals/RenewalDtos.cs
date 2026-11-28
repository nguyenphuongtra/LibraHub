using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.DTOs.Renewals;

public class RenewalCreateDto
{
    public Guid BorrowingDetailId { get; set; }
    public DateOnly RequestedDueDate { get; set; }
    [Required, MaxLength(500)] public string Reason { get; set; } = "";
}

public class RenewalReviewDto
{
    [Required, RegularExpression("^(Approved|Rejected)$")]
    public string Status { get; set; } = "";
    [MaxLength(500)] public string? RejectionReason { get; set; }
}

public class RenewalFeePreviewDto
{
    public decimal Amount { get; set; }
}

public class RenewalResponseDto
{
    public Guid Id { get; set; }
    public Guid BorrowingDetailId { get; set; }
    public Guid UserId { get; set; }
    public string BorrowerName { get; set; } = "";
    public string BookTitle { get; set; } = "";
    public string? CopyCode { get; set; }
    public DateOnly OriginalDueDate { get; set; }
    public DateOnly RequestedDueDate { get; set; }
    public decimal RenewalFeeAmount { get; set; }
    public string Reason { get; set; } = "";
    public string Status { get; set; } = "";
    public DateTime RequestedAt { get; set; }
    public Guid? ReviewedBy { get; set; }
    public DateTime? ReviewedAt { get; set; }
    public string? RejectionReason { get; set; }
}

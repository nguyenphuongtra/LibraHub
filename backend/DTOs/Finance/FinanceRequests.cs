using System.ComponentModel.DataAnnotations;
namespace LibraryManagementSystem_BE.DTOs.Finance;

public class MembershipRequest
{
    [Required, MaxLength(100)] public string Name { get; set; } = "";
    public bool Status { get; set; } = true;
}
public class AssignMembershipRequest { public Guid MembershipId { get; set; } }
public class BorrowingPolicyRequest
{
    public Guid MembershipId { get; set; }
    [Range(1, 10000)] public int MaxBooks { get; set; }
    [Range(1, 3650)] public int BorrowDays { get; set; }
    [Range(0, 100)] public int MaxRenewals { get; set; }
    public DateOnly EffectiveFrom { get; set; }
    public DateOnly? EffectiveTo { get; set; }
    public bool Status { get; set; } = true;
}
public class FinePolicyRequest
{
    [Required, RegularExpression("^(Overdue|Damaged|Lost|Renewal)$")] public string FineType { get; set; } = "";
    public Guid MembershipId { get; set; }
    [Range(typeof(decimal), "0", "99999999.99", ParseLimitsInInvariantCulture = true, ConvertValueInInvariantCulture = true)] public decimal AmountPerDay { get; set; }
    [Range(typeof(decimal), "0", "99999999.99", ParseLimitsInInvariantCulture = true, ConvertValueInInvariantCulture = true)] public decimal FixedAmount { get; set; }
    public DateOnly EffectiveFrom { get; set; }
    public DateOnly? EffectiveTo { get; set; }
    public bool Status { get; set; } = true;
}
public class FineRequest
{
    public Guid BorrowingDetailId { get; set; }
    [Required, RegularExpression("^(Overdue|Damaged|Lost)$")] public string FineType { get; set; } = "";
    [Range(typeof(decimal), "0.01", "99999999.99", ParseLimitsInInvariantCulture = true, ConvertValueInInvariantCulture = true)] public decimal Amount { get; set; }
    [Required, MaxLength(255)] public string Reason { get; set; } = "";
}
public class ReasonRequest { [Required, MaxLength(255)] public string Reason { get; set; } = ""; }
public class PaymentRequest
{
    public Guid FineId { get; set; }
    [Range(typeof(decimal), "0.01", "99999999.99", ParseLimitsInInvariantCulture = true, ConvertValueInInvariantCulture = true)] public decimal Amount { get; set; }
    [Required, RegularExpression("^(Cash|BankTransfer|Card|VNPay)$")] public string PaymentMethod { get; set; } = "Cash";
    [Required, MaxLength(100), RegularExpression("^[A-Za-z0-9_-]+$")] public string TransactionCode { get; set; } = "";
    [MaxLength(255)] public string? Note { get; set; }
}
public class FineResponse
{
    public Guid Id { get; set; }
    public Guid BorrowingDetailId { get; set; }
    public Guid UserId { get; set; }
    public string BorrowerName { get; set; } = "";
    public string? BorrowerCode { get; set; }
    public string BookTitle { get; set; } = "";
    public string? CopyCode { get; set; }
    public DateOnly DueDate { get; set; }
    public int OverdueDays { get; set; }
    public string FineType { get; set; } = "";
    public decimal Amount { get; set; }
    public decimal PaidAmount { get; set; }
    public decimal PendingAmount { get; set; }
    public decimal OutstandingAmount { get; set; }
    public string Status { get; set; } = "";
    public string? Reason { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
}
public class MyOverdueCopyResponse
{
    public Guid BorrowingId { get; set; }
    public Guid BorrowingDetailId { get; set; }
    public string BookTitle { get; set; } = "";
    public string? CopyCode { get; set; }
    public DateOnly DueDate { get; set; }
    public int OverdueDays { get; set; }
    public decimal? EstimatedAmount { get; set; }
}
public class PaymentResponse
{
    public Guid Id { get; set; }
    public Guid FineId { get; set; }
    public Guid UserId { get; set; }
    public string BorrowerName { get; set; } = "";
    public string? BorrowerCode { get; set; }
    public string FineType { get; set; } = "";
    public string BookTitle { get; set; } = "";
    public string? CopyCode { get; set; }
    public decimal Amount { get; set; }
    public DateTime PaymentDate { get; set; }
    public string PaymentMethod { get; set; } = "";
    public string TransactionCode { get; set; } = "";
    public string Status { get; set; } = "";
    public string? Note { get; set; }
}

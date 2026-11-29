using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.DTOs.Borrowings;

public class BorrowingReturnPreviewRequest
{
    [Required, MinLength(1)]
    public List<BorrowingReturnPreviewItemRequest> Items { get; set; } = new();
}

public class BorrowingReturnPreviewItemRequest
{
    public Guid BorrowingDetailId { get; set; }
    [Required, RegularExpression("^(New|Good|Worn|Damaged|Lost)$")]
    public string Condition { get; set; } = "Good";
}

public class BorrowingReturnPreviewResponse
{
    public List<BorrowingReturnPreviewItemResponse> Items { get; set; } = new();
    public decimal TotalAmount => Items.Sum(item => item.TotalAmount);
    public bool RequiresManualAssessment => Items.Any(item => item.RequiresManualAssessment);
}

public class BorrowingReturnPreviewItemResponse
{
    public Guid BorrowingDetailId { get; set; }
    public int OverdueDays { get; set; }
    public bool HasPendingVnPay { get; set; }
    public bool RequiresManualAssessment { get; set; }
    public decimal TotalAmount => Charges.Sum(charge => charge.Amount);
    public List<BorrowingReturnPreviewCharge> Charges { get; set; } = new();
}

public class BorrowingReturnPreviewCharge
{
    public string FineType { get; set; } = string.Empty;
    public decimal Amount { get; set; }
}

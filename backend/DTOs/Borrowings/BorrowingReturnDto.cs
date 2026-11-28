using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.DTOs.Borrowings;

public class BorrowingReturnDto
{
    [Required, RegularExpression("^(New|Good|Worn|Damaged|Lost)$")]
    public string Condition { get; set; } = "Good";
    [MaxLength(500)] public string? Note { get; set; }
    [Range(typeof(decimal), "0", "99999999.99", ParseLimitsInInvariantCulture = true, ConvertValueInInvariantCulture = true)]
    public decimal? PaymentAmount { get; set; }
    [RegularExpression("^(Cash|BankTransfer|Card)$")]
    public string? PaymentMethod { get; set; }
    [MaxLength(100), RegularExpression("^[A-Za-z0-9_-]+$")]
    public string? TransactionCode { get; set; }
}

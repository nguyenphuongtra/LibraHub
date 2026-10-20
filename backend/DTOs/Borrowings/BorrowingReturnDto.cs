using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.DTOs.Borrowings;

public class BorrowingReturnDto
{
    [Required, RegularExpression("^(New|Good|Worn|Damaged|Lost)$")]
    public string Condition { get; set; } = "Good";
    [MaxLength(500)] public string? Note { get; set; }
}

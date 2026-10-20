using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Text.Json.Serialization;

namespace LibraryManagementSystem_BE.Models;

public class Payment
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid FineId { get; set; }
    [Column(TypeName = "decimal(10,2)")] public decimal Amount { get; set; }
    public DateTime PaymentDate { get; set; } = DateTime.UtcNow;
    [Required, Column(TypeName = "varchar(30)")] public string PaymentMethod { get; set; } = "";
    [Required, Column(TypeName = "varchar(100)")] public string TransactionCode { get; set; } = "";
    [Required, Column(TypeName = "varchar(20)")] public string Status { get; set; } = "Completed";
    [MaxLength(255)] public string? Note { get; set; }
    [JsonIgnore] public Fine Fine { get; set; } = null!;
}

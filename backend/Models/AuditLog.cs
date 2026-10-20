using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Text.Json.Serialization;

namespace LibraryManagementSystem_BE.Models;

public class AuditLog
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid? UserId { get; set; }
    [Required, Column(TypeName = "varchar(50)")] public string Action { get; set; } = "";
    [Required, Column(TypeName = "varchar(100)")] public string EntityName { get; set; } = "";
    public Guid EntityId { get; set; }
    public string? OldValue { get; set; }
    public string? NewValue { get; set; }
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
    [Column(TypeName = "varchar(45)")] public string? IPAddress { get; set; }
    [JsonIgnore] public User? User { get; set; }
}

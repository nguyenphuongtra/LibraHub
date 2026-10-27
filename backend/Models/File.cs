using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace LibraryManagementSystem_BE.Models;

[Table("Files")]
public class File
{
    [Key]
    public Guid Id { get; set; }

    [Required]
    [MaxLength(255)]
    public string OriginalFileName { get; set; } = string.Empty;

    [Required]
    [MaxLength(100)]
    public string ContentType { get; set; } = string.Empty;

    [Required]
    [MaxLength(80)]
    public string StorageFileName { get; set; } = string.Empty;

    public long Length { get; set; }
    public DateTime UploadedAt { get; set; } = DateTime.UtcNow;
}

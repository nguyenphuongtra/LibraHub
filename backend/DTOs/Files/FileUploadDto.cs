using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Http;

namespace LibraryManagementSystem_BE.DTOs.Files;

public class FileUploadDto
{
    [Required]
    public IFormFile? File { get; set; }
}
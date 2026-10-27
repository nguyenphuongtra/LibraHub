namespace LibraryManagementSystem_BE.DTOs.Files;

public class FileDownloadDto
{
    public required Stream Content { get; init; }
    public required string FileName { get; init; }
    public required string ContentType { get; init; }
}
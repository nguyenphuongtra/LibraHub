using LibraryManagementSystem_BE.DTOs.Files;

namespace LibraryManagementSystem_BE.Services;

public interface IFileService
{
    Task<FileResponseDto> UploadAsync(FileUploadDto dto, CancellationToken cancellationToken);
    Task<FileDownloadDto> DownloadAsync(Guid id, CancellationToken cancellationToken);
}
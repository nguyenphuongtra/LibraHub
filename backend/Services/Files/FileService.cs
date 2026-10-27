
using LibraryManagementSystem_BE.DTOs.Files;
using LibraryManagementSystem_BE.Models;
using LibraryManagementSystem_BE.Repositories;

namespace LibraryManagementSystem_BE.Services;

public class FileService : IFileService
{
    private const long MaxFileSize = 10 * 1024 * 1024;

    private static readonly IReadOnlyDictionary<
        string, (string ContentType, byte[] Signature)> AllowedTypes =
        new Dictionary<string, (string, byte[])>(
            StringComparer.OrdinalIgnoreCase)
        {
            [".pdf"] = ("application/pdf", "%PDF-"u8.ToArray()),
            [".jpg"] = ("image/jpeg", [0xFF, 0xD8, 0xFF]),
            [".jpeg"] = ("image/jpeg", [0xFF, 0xD8, 0xFF]),
            [".png"] = ("image/png", [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]),
            [".webp"] = ("image/webp", "RIFF"u8.ToArray())
        };

    private readonly IFilesRepository _repository;
    private readonly IFileStorageService _storage;

    public FileService(
        IFilesRepository repository,
        IFileStorageService storage)
    {
        _repository = repository;
        _storage = storage;
    }

    public async Task<FileResponseDto> UploadAsync(
        FileUploadDto dto,
        CancellationToken cancellationToken)
    {
        var upload = dto.File;

        if (upload == null || upload.Length == 0)
        {
            throw new InvalidDataException(
                "A non-empty file is required.");
        }

        if (upload.Length > MaxFileSize)
        {
            throw new InvalidDataException(
                "File size must not exceed 10 MB.");
        }

        var originalFileName = Path.GetFileName(
            upload.FileName.Replace('\\', '/'));

        if (string.IsNullOrWhiteSpace(originalFileName)
            || originalFileName.Length > 255)
        {
            throw new InvalidDataException(
                "File name is invalid or too long.");
        }

        var extension = Path.GetExtension(originalFileName);

        if (!AllowedTypes.TryGetValue(
            extension, out var fileType))
        {
            throw new InvalidDataException(
                "Only PDF, JPEG, PNG, and WebP files are allowed.");
        }

        await using var memoryStream = new MemoryStream(
            (int)upload.Length);

        await upload.CopyToAsync(
            memoryStream,
            cancellationToken);

        memoryStream.Position = 0;

        var signature = new byte[fileType.Signature.Length];

        var bytesRead = await memoryStream.ReadAsync(
            signature.AsMemory(),
            cancellationToken);

        if (bytesRead != signature.Length ||
            !signature.AsSpan().SequenceEqual(
                fileType.Signature))
        {
            throw new InvalidDataException(
                "The file content does not match its extension.");
        }

        if (extension.Equals(
            ".webp",
            StringComparison.OrdinalIgnoreCase))
        {
            var webpHeader = new byte[12];

            memoryStream.Position = 0;

            var headerBytesRead = await memoryStream.ReadAsync(
                webpHeader.AsMemory(),
                cancellationToken);

            if (headerBytesRead != webpHeader.Length
                || !webpHeader.AsSpan(0, 4)
                    .SequenceEqual("RIFF"u8)
                || !webpHeader.AsSpan(8, 4)
                    .SequenceEqual("WEBP"u8))
            {
                throw new InvalidDataException(
                    "The file content is not a valid WebP image.");
            }
        }

        memoryStream.Position = 0;

        var storageFileName =
            $"{Guid.NewGuid():N}{extension.ToLowerInvariant()}";

        var file = new Models.File
        {
            Id = Guid.NewGuid(),
            OriginalFileName = originalFileName,
            ContentType = fileType.ContentType,
            StorageFileName = storageFileName,
            Length = upload.Length,
            UploadedAt = DateTime.UtcNow
        };

        await _storage.SaveAsync(
            storageFileName,
            memoryStream,
            cancellationToken);

        try
        {
            await _repository.AddAsync(file);
        }
        catch
        {
            await _storage.DeleteAsync(storageFileName);
            throw;
        }

        return ToResponse(file);
    }

    public async Task<FileDownloadDto> DownloadAsync(
        Guid id,
        CancellationToken cancellationToken)
    {
        var file = await _repository.GetByIdAsync(id);

        if (file == null)
        {
            throw new KeyNotFoundException(
                $"File with Id = {id} was not found.");
        }

        return new FileDownloadDto
        {
            Content = await _storage.OpenReadAsync(
                file.StorageFileName,
                cancellationToken),
            FileName = file.OriginalFileName,
            ContentType = file.ContentType
        };
    }

    private static FileResponseDto ToResponse(
        Models.File file) => new()
    {
        Id = file.Id,
        FileName = file.OriginalFileName,
        ContentType = file.ContentType,
        Length = file.Length,
        UploadedAt = file.UploadedAt,
        DownloadUrl = $"/api/files/{file.Id}"
    };
}

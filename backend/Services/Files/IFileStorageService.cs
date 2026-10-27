namespace LibraryManagementSystem_BE.Services;

public interface IFileStorageService
{
    Task SaveAsync(string storageFileName, Stream content, CancellationToken cancellationToken);
    Task<Stream> OpenReadAsync(string storageFileName, CancellationToken cancellationToken);
    Task DeleteAsync(string storageFileName);
}
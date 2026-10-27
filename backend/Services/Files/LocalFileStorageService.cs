namespace LibraryManagementSystem_BE.Services;

public class LocalFileStorageService : IFileStorageService
{
    private readonly string _storageDirectory;

    public LocalFileStorageService(IWebHostEnvironment environment)
    {
        _storageDirectory = Path.Combine(environment.ContentRootPath, "App_Data", "uploads");
        Directory.CreateDirectory(_storageDirectory);
    }

    public async Task SaveAsync(string storageFileName, Stream content, CancellationToken cancellationToken)
    {
        var path = GetPath(storageFileName);
        await using var target = new FileStream(path, FileMode.CreateNew, FileAccess.Write, FileShare.None);
        await content.CopyToAsync(target, cancellationToken);
    }

    public Task<Stream> OpenReadAsync(string storageFileName, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        Stream content = new FileStream(GetPath(storageFileName), FileMode.Open, FileAccess.Read, FileShare.Read);
        return Task.FromResult(content);
    }

    public Task DeleteAsync(string storageFileName)
    {
        var path = GetPath(storageFileName);
        if (System.IO.File.Exists(path))
        {
            System.IO.File.Delete(path);
        }

        return Task.CompletedTask;
    }

    private string GetPath(string storageFileName)
    {
        if (!Guid.TryParseExact(Path.GetFileNameWithoutExtension(storageFileName), "N", out _)
            || Path.GetFileName(storageFileName) != storageFileName)
        {
            throw new InvalidOperationException("Invalid storage file name.");
        }

        return Path.Combine(_storageDirectory, storageFileName);
    }
}
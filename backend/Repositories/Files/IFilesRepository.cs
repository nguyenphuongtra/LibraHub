using LibraryManagementSystem_BE.Models;

namespace LibraryManagementSystem_BE.Repositories;

public interface IFilesRepository
{
    Task<Models.File?> GetByIdAsync(Guid id);
    Task AddAsync(Models.File file);
}
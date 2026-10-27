using LibraryManagementSystem_BE.Data;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem_BE.Repositories;

public class FilesRepository : IFilesRepository
{
    private readonly ApplicationDbContext _context;

    public FilesRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public Task<Models.File?> GetByIdAsync(Guid id)
        => _context.Files.AsNoTracking().FirstOrDefaultAsync(file => file.Id == id);

    public async Task AddAsync(Models.File file)
    {
        _context.Files.Add(file);
        await _context.SaveChangesAsync();
    }
}
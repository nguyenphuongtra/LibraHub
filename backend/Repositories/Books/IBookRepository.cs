using LibraryManagementSystem_BE.Models;

namespace LibraryManagementSystem_BE.Repositories
{
    public interface IBookRepository
    {
        Task<(IEnumerable<Book> Items, int Total)> GetAllAsync(
            string? keyword = null,
            Guid? categoryId = null,
            Guid? publisherId = null,
            Guid? authorId = null,
            string? sortBy = null,
            string? sortDirection = null,
            int page = 1,
            int pageSize = 20);
        Task<Book?> GetByIdAsync(Guid id);
        Task<Book?> GetByIsbnAsync(string isbn);
        Task AddAsync(Book book);
        Task UpdateAsync(Book book);
        Task SaveChangesAsync();
    }
}

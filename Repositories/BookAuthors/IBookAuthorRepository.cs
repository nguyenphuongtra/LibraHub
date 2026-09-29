using LibraryManagementSystem_BE.Models;

namespace LibraryManagementSystem_BE.Repositories
{
    public interface IBookAuthorRepository
    {
        Task<IEnumerable<BookAuthor>> GetAllAsync(Guid? bookId = null, Guid? authorId = null);
        Task<BookAuthor?> GetAsync(Guid bookId, Guid authorId);
        Task AddAsync(BookAuthor bookAuthor);
        void Remove(BookAuthor bookAuthor);
        Task SaveChangesAsync();
    }
}

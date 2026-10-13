using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.Models;

namespace LibraryManagementSystem_BE.Repositories
{
    public interface IBookCopiesRepository
    {
        Task<IEnumerable<BookCopies>> GetAllAsync(Guid? bookId = null);
        Task<BookCopies?> GetByIdAsync(Guid id);
        Task AddAsync(BookCopies bookCopy);
        Task UpdateAsync(BookCopies bookCopy);
        Task SaveChangesAsync();
    }
}

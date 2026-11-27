using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.Models;

namespace LibraryManagementSystem_BE.Repositories
{
    public interface IBookCopiesRepository
    {
        Task<(IEnumerable<BookCopies> Items, int Total)> GetAllAsync(
            Guid? bookId = null,
            string? keyword = null,
            string? status = null,
            Guid? locationId = null,
            int page = 1,
            int pageSize = 20);
        Task<BookCopies?> GetByIdAsync(Guid id);
        Task AddAsync(BookCopies bookCopy);
        Task UpdateAsync(BookCopies bookCopy);
        Task SaveChangesAsync();
    }
}

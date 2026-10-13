using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.Models;

namespace LibraryManagementSystem_BE.Repositories
{
    public interface IReviewRepository
    {
        Task<IEnumerable<Review>> GetAllAsync(Guid? userId = null, Guid? bookId = null);
        Task<Review?> GetByIdAsync(Guid id);
        Task<Review?> GetByUserAndBookAsync(Guid userId, Guid bookId);
        Task AddAsync(Review review);
        Task UpdateAsync(Review review);
        Task SaveChangesAsync();
    }
}
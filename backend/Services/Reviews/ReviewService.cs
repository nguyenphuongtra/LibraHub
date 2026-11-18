using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.DTOs.Reviews;
using LibraryManagementSystem_BE.Models;
using LibraryManagementSystem_BE.Repositories;

namespace LibraryManagementSystem_BE.Services
{
    public class ReviewService : IReviewService
    {
        private readonly IReviewRepository _reviewRepository;

        public ReviewService(IReviewRepository reviewRepository)
        {
            _reviewRepository = reviewRepository;
        }

        public async Task<(IEnumerable<ReviewResponseDto> Items, int Total)> GetAllAsync(
            Guid? userId = null,
            Guid? bookId = null,
            int page = 1,
            int pageSize = 20)
        {
            var (reviews, total) = await _reviewRepository.GetAllAsync(userId, bookId, page, pageSize);
            return (reviews.Select(MapToResponseDto), total);
        }

        public async Task<ReviewResponseDto?> GetByIdAsync(Guid id)
        {
            var review = await _reviewRepository.GetByIdAsync(id);
            if (review == null) return null;

            return MapToResponseDto(review);
        }

        public async Task<ReviewResponseDto> CreateAsync(ReviewCreateDto dto)
        {
            if (!await _reviewRepository.HasBorrowedBookAsync(dto.UserId, dto.BookId))
                throw new InvalidOperationException("You can only rate books that you have previously borrowed.");

            var existing = await _reviewRepository.GetByUserAndBookAsync(dto.UserId, dto.BookId);
            if (existing != null)
                throw new InvalidOperationException("User has already reviewed this book.");

            if (dto.Rating < 1 || dto.Rating > 5)
                throw new ArgumentException("Rating must be between 1 and 5.");

            var review = new Review
            {
                Id = Guid.NewGuid(),
                UserId = dto.UserId,
                BookId = dto.BookId,
                Rating = dto.Rating,
                Comment = dto.Comment?.Trim(),
                ReviewDate = DateTime.UtcNow,
                Status = dto.Status?.Trim(),
                CreatedAt = DateTime.UtcNow
            };

            await _reviewRepository.AddAsync(review);
            await _reviewRepository.SaveChangesAsync();

            return MapToResponseDto(review);
        }

        public async Task<ReviewResponseDto> UpdateAsync(Guid id, ReviewUpdateDto dto)
        {
            var review = await _reviewRepository.GetByIdAsync(id);
            if (review == null)
                throw new KeyNotFoundException($"Review with ID {id} not found.");

            if (dto.Rating < 1 || dto.Rating > 5)
                throw new ArgumentException("Rating must be between 1 and 5.");

            review.Rating = dto.Rating;
            review.Comment = dto.Comment?.Trim();
            review.Status = dto.Status?.Trim();
            review.UpdatedAt = DateTime.UtcNow;

            await _reviewRepository.UpdateAsync(review);
            await _reviewRepository.SaveChangesAsync();

            return MapToResponseDto(review);
        }

        public async Task DeleteAsync(Guid id)
        {
            var review = await _reviewRepository.GetByIdAsync(id);
            if (review == null)
                throw new KeyNotFoundException($"Review with ID {id} not found.");

            // Soft delete
            review.DeletedAt = DateTime.UtcNow;

            await _reviewRepository.UpdateAsync(review);
            await _reviewRepository.SaveChangesAsync();
        }

        private static ReviewResponseDto MapToResponseDto(Review r)
        {
            return new ReviewResponseDto
            {
                Id = r.Id,
                UserId = r.UserId,
                BookId = r.BookId,
                Rating = r.Rating,
                Comment = r.Comment,
                ReviewDate = r.ReviewDate,
                Status = r.Status,
                CreatedAt = r.CreatedAt,
                UpdatedAt = r.UpdatedAt
            };
        }
    }
}
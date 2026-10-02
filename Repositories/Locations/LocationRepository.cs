using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using LibraryManagementSystem_BE.Data;
using LibraryManagementSystem_BE.Models;

namespace LibraryManagementSystem_BE.Repositories
{
    public class LocationRepository : ILocationRepository
    {
        private readonly ApplicationDbContext _context;

        public LocationRepository(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<List<Location>> GetAllAsync()
            => await _context.Locations
                .Where(l => l.DeletedAt == null)
                .OrderBy(l => l.Code)
                .ToListAsync();

        public async Task<Location?> GetByIdAsync(Guid id)
            => await _context.Locations
                .FirstOrDefaultAsync(l => l.Id == id && l.DeletedAt == null);

        public async Task AddAsync(Location location)
        {
            _context.Locations.Add(location);
            await _context.SaveChangesAsync();
        }

        public async Task UpdateAsync(Location location)
        {
            location.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
        }

        public async Task SoftDeleteAsync(Location location)
        {
            location.DeletedAt = DateTime.UtcNow;
            location.Status = false;
            await _context.SaveChangesAsync();
        }

        public async Task<bool> ExistsByCodeAsync(string code)
            => await _context.Locations
                .AnyAsync(l => l.Code == code && l.DeletedAt == null);
    }
}

namespace LibraryManagementSystem_BE.DTOs.Common
{
    public class UserQueryParameters
    {
        private const int MaxPageSize = 50;

        public int PageNumber { get; set; } = 1;

        private int _pageSize = 10;
        public int PageSize
        {
            get => _pageSize;
            set => _pageSize = Math.Clamp(value, 1, MaxPageSize);
        }

        public string? SearchTerm { get; set; }
        public string? Role { get; set; }
        public string? SortBy { get; set; }
        public bool IsDescending { get; set; }
    }
}

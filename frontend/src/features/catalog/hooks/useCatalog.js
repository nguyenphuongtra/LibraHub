import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../../hooks/useAuth';
import { bookAuthorsApi } from '../../book-management/api/bookAuthorsApi';
import { bookCopiesApi } from '../../book-management/api/bookCopiesApi';
import { reviewsApi } from '../../reviews/api/reviewsApi';
import { enrichBooks } from '../utils/catalogQuery';
import { useBooks } from './useBooks';

/**
 * Gom dữ liệu thật cho trang danh mục:
 *  - sách (công khai)           GET /api/Books
 *  - tác giả của từng sách      GET /api/book-authors  (công khai)
 *  - điểm đánh giá              GET /api/Reviews       (công khai)
 *  - số bản sao còn / tổng      GET /api/BookCopies    (cần đăng nhập)
 * Thể loại, nhà xuất bản, ngôn ngữ, năm xuất bản lấy trực tiếp từ danh sách sách.
 * Nguồn phụ lỗi thì trang vẫn hiển thị sách, chỉ ẩn phần thông tin tương ứng.
 */
export function useCatalog() {
  const { isAuthenticated } = useAuth();
  const booksQuery = useBooks();
  const authorsQuery = useQuery({
    queryKey: ['catalog', 'book-authors'],
    queryFn: ({ signal }) => bookAuthorsApi.getAll({}, { signal }),
  });
  const reviewsQuery = useQuery({
    queryKey: ['catalog', 'reviews'],
    queryFn: ({ signal }) => reviewsApi.getAll({}, { signal }),
  });
  const copiesQuery = useQuery({
    queryKey: ['catalog', 'copies'],
    queryFn: ({ signal }) => bookCopiesApi.getAll({}, { signal }),
    enabled: isAuthenticated,
  });

  const books = useMemo(
    () =>
      enrichBooks(booksQuery.data, {
        bookAuthors: authorsQuery.data,
        reviews: reviewsQuery.data,
        copies: copiesQuery.data,
      }),
    [booksQuery.data, authorsQuery.data, reviewsQuery.data, copiesQuery.data],
  );

  const capabilities = useMemo(
    () => ({
      hasAuthors: authorsQuery.isSuccess,
      hasRatings: reviewsQuery.isSuccess,
      hasStock: copiesQuery.isSuccess,
    }),
    [authorsQuery.isSuccess, reviewsQuery.isSuccess, copiesQuery.isSuccess],
  );

  const isPending =
    booksQuery.isPending ||
    authorsQuery.isPending ||
    reviewsQuery.isPending ||
    (isAuthenticated && copiesQuery.isPending);

  return {
    books,
    capabilities,
    isGuest: !isAuthenticated,
    isPending,
    error: booksQuery.error,
    refetch: booksQuery.refetch,
  };
}

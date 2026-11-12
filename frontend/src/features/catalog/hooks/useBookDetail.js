import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../../hooks/useAuth';
import { locationsApi } from '../../acquisitions/api/locationsApi';
import { bookAuthorsApi } from '../../book-management/api/bookAuthorsApi';
import { bookCopiesApi } from '../../book-management/api/bookCopiesApi';
import { reviewsApi } from '../../reviews/api/reviewsApi';
import { authorsApi } from '../api/authorsApi';

// API có thể trả mảng hoặc object phân trang { items, total, ... }.
const toArray = (payload) =>
  Array.isArray(payload) ? payload : Array.isArray(payload?.items) ? payload.items : [];

export function useBookCopies(bookId) {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['book-detail', 'copies', bookId],
    queryFn: async ({ signal }) => toArray(await bookCopiesApi.getAll({ bookId }, { signal })),
    enabled: isAuthenticated && Boolean(bookId),
  });
}

export function useBookReviews(bookId) {
  return useQuery({
    queryKey: ['reviews', 'book', bookId],
    queryFn: async ({ signal }) => toArray(await reviewsApi.getAll({ bookId }, { signal })),
    enabled: Boolean(bookId),
  });
}

export function useBookAuthors(bookId) {
  return useQuery({
    queryKey: ['book-detail', 'authors', bookId],
    enabled: Boolean(bookId),
    queryFn: async ({ signal }) => {
      const links = toArray(await bookAuthorsApi.getAll({ bookId }, { signal }));
      const results = await Promise.allSettled(
        links.map((link) => authorsApi.getById(link.authorId, { signal })),
      );
      return links.map((link, index) => {
        const result = results[index];
        const detail = result.status === 'fulfilled' ? result.value : null;
        return {
          id: link.authorId,
          name: detail?.name ?? link.authorName,
          bio: detail?.bio ?? null,
          nationality: detail?.nationality ?? null,
        };
      });
    },
  });
}

export function useShelfLocations() {
  const { user, isAuthenticated } = useAuth();
  const isStaff = user?.role === 'Admin' || user?.role === 'Librarian';
  return useQuery({
    queryKey: ['book-detail', 'locations'],
    queryFn: async ({ signal }) => toArray(await locationsApi.getAll({ signal })),
    enabled: isAuthenticated && isStaff,
    select: (locations) => new Map(toArray(locations).map((location) => [location.id, location.code])),
  });
}

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../../hooks/useAuth';
import { bookAuthorsApi } from '../../book-management/api/bookAuthorsApi';
import { bookCopiesApi } from '../../book-management/api/bookCopiesApi';
import { reviewsApi } from '../../reviews/api/reviewsApi';
import { enrichBooks } from '../utils/catalogQuery';
import { booksApi } from '../api/booksApi';

const PAGE_SIZE = 100;
const MAX_PAGES = 50;

async function fetchAllBooks(signal) {
  const byId = new Map();
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const payload = await booksApi.getAll({ page, pageSize: PAGE_SIZE }, { signal });
    if (Array.isArray(payload)) return payload;
    const items = payload?.items ?? [];
    const before = byId.size;
    items.forEach((book) => byId.set(book.id, book));
    const total = payload?.total ?? byId.size;
    if (byId.size === before || byId.size >= total) break;
  }
  return [...byId.values()];
}

export function useCatalog() {
  const { isAuthenticated } = useAuth();
  const booksQuery = useQuery({
    queryKey: ['catalog', 'books', 'all'],
    queryFn: ({ signal }) => fetchAllBooks(signal),
  });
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

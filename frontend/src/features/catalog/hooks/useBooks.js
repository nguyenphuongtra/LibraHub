import { useQuery } from '@tanstack/react-query';
import { booksApi } from '../api/booksApi';

export function useBooks(filters = {}) {
  return useQuery({
    queryKey: ['books', filters],
    queryFn: ({ signal }) => booksApi.getAll(filters, { signal }),
  });
}

export function useBook(id) {
  return useQuery({
    queryKey: ['books', 'detail', id],
    queryFn: ({ signal }) => booksApi.getById(id, { signal }),
    enabled: Boolean(id),
  });
}

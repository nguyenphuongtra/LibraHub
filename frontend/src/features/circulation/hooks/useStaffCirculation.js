import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usersApi } from '../../users/api/usersApi';
import { booksApi } from '../../catalog/api/booksApi';
import { bookCopiesApi } from '../../book-management/api/bookCopiesApi';
import { locationsApi } from '../../acquisitions/api/locationsApi';
import { borrowingsApi } from '../api/borrowingsApi';

const PAGE_SIZE = 50;

async function fetchPages(fetchPage, signal) {
  const first = await fetchPage(1, signal);
  const pages = [first];
  for (let page = 2; page <= (first.totalPages ?? 1); page += 1) {
    pages.push(await fetchPage(page, signal));
  }
  return pages.flatMap((result) => result.items ?? []);
}

export function useStaffMembers(searchTerm) {
  const term = searchTerm.trim();
  return useQuery({
    queryKey: ['staff-circulation', 'members', term],
    queryFn: ({ signal }) => usersApi.getAll({ pageNumber: 1, pageSize: 20, role: 'Member', searchTerm: term }, { signal }),
    enabled: term.length >= 2,
  });
}

export function useStaffBookSearch(keyword) {
  const searchTerm = keyword.trim();
  return useQuery({
    queryKey: ['staff-circulation', 'book-search', searchTerm],
    queryFn: ({ signal }) => fetchPages(
      (page, pageSignal) => booksApi.getAll({ keyword: searchTerm, page, pageSize: PAGE_SIZE }, { signal: pageSignal }),
      signal,
    ),
    enabled: searchTerm.length >= 2,
  });
}

export function useStaffBookCopies(bookId) {
  return useQuery({
    queryKey: ['staff-circulation', 'copies', bookId],
    queryFn: ({ signal }) => fetchPages(
      (page, pageSignal) => bookCopiesApi.getAll({ bookId, status: 'Available', page, pageSize: PAGE_SIZE }, { signal: pageSignal }),
      signal,
    ),
    enabled: Boolean(bookId),
  });
}

export function useStaffLocations() {
  return useQuery({
    queryKey: ['staff-circulation', 'locations'],
    queryFn: ({ signal }) => locationsApi.getAll({ signal }),
  });
}

export function useStaffBorrowings() {
  return useQuery({
    queryKey: ['borrowings', 'staff', 'all-pages'],
    queryFn: ({ signal }) => fetchPages(
      (page, pageSignal) => borrowingsApi.getAll({ page, pageSize: PAGE_SIZE }, { signal: pageSignal }),
      signal,
    ),
  });
}

function useInvalidateCirculation() {
  const client = useQueryClient();
  return () => {
    client.invalidateQueries({ queryKey: ['borrowings'] });
    client.invalidateQueries({ queryKey: ['book-detail', 'copies'] });
    client.invalidateQueries({ queryKey: ['staff-circulation', 'copies'] });
    client.invalidateQueries({ queryKey: ['reservations'] });
  };
}

export function useCreateStaffBorrowing() {
  const invalidate = useInvalidateCirculation();
  return useMutation({
    mutationFn: (payload) => borrowingsApi.create(payload),
    onSuccess: invalidate,
  });
}

export function useReturnBorrowingCopy() {
  const invalidate = useInvalidateCirculation();
  return useMutation({
    mutationFn: ({ borrowingId, bookCopyId, payload }) => borrowingsApi.returnCopy(borrowingId, bookCopyId, payload),
    onSuccess: invalidate,
  });
}

export function useReturnPreview(borrowingId, items) {
  return useQuery({
    queryKey: ['return-preview', borrowingId, items],
    queryFn: ({ signal }) => borrowingsApi.previewReturn(borrowingId, items, { signal }),
    enabled: Boolean(borrowingId && items.length),
    staleTime: 0,
  });
}

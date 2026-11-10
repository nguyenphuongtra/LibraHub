import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../hooks/useAuth';
import { bookAuthorsApi } from '../../book-management/api/bookAuthorsApi';
import { booksApi } from '../../catalog/api/booksApi';
import { reservationsApi } from '../api/reservationsApi';

// Backend tạo đặt trước với Status = "Waiting"; chỉ trạng thái này (hoặc Ready) còn hiệu lực trong hàng chờ.
const ACTIVE_STATUSES = new Set(['Waiting', 'Ready']);

export function extractItems(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

export function normalizeReservationStatus(reservation) {
  const raw = String(reservation?.status ?? 'Waiting').trim().toLowerCase();
  if (raw === 'ready' || raw === 'available') return 'ready';
  if (raw === 'cancelled' || raw === 'canceled') return 'cancelled';
  if (raw === 'expired') return 'expired';
  if (raw === 'completed' || raw === 'fulfilled') return 'completed';
  if (reservation?.expiredDate) {
    const [y, m, d] = String(reservation.expiredDate).slice(0, 10).split('-').map(Number);
    if (y && m && d) {
      const exp = new Date(y, m - 1, d);
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      if (exp < today) return 'expired';
    }
  }
  return 'waiting';
}

/** Id các sách mà người dùng hiện tại đang đặt trước (để khóa nút "Đặt trước"). */
export function useActiveReservationBookIds() {
  const { user, isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['reservations', 'mine', user?.id],
    queryFn: ({ signal }) => reservationsApi.getAll({ userId: user.id, page: 1, pageSize: 100 }, { signal }),
    enabled: isAuthenticated && Boolean(user?.id),
    select: (response) =>
      new Set(
        extractItems(response)
          .filter((reservation) => ACTIVE_STATUSES.has(reservation.status))
          .map((reservation) => reservation.bookId),
      ),
  });
}

export function useReserveBook() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ bookId, note }) => reservationsApi.create({ userId: user.id, bookId, note }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['reservations'] }),
  });
}

export function useCancelReservation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id) => {
      try {
        return await reservationsApi.update(id, { status: 'Cancelled' });
      } catch (err) {
        if (err?.response?.status === 404 || err?.response?.status === 405) {
          return await reservationsApi.remove(id);
        }
        throw err;
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['reservations'] }),
  });
}

/**
 * Gom dữ liệu thật cho trang "Đặt trước của tôi":
 *  - danh sách đặt trước của user hiện tại: GET /api/Reservations
 *  - thông tin sách:                        GET /api/Books
 *  - tác giả của sách:                      GET /api/book-authors
 */
export function useMyReservations() {
  const { user, isAuthenticated } = useAuth();

  const reservationsQuery = useQuery({
    queryKey: ['reservations', 'mine', user?.id],
    queryFn: ({ signal }) => reservationsApi.getAll({ userId: user.id, page: 1, pageSize: 100 }, { signal }),
    enabled: isAuthenticated && Boolean(user?.id),
  });

  const booksQuery = useQuery({
    queryKey: ['books', {}],
    queryFn: ({ signal }) => booksApi.getAll({}, { signal }),
    enabled: isAuthenticated,
  });

  const authorsQuery = useQuery({
    queryKey: ['catalog', 'book-authors'],
    queryFn: ({ signal }) => bookAuthorsApi.getAll({}, { signal }),
    enabled: isAuthenticated,
  });

  const items = useMemo(() => {
    const rawReservations = extractItems(reservationsQuery.data);
    const booksList = extractItems(booksQuery.data);
    const bookAuthorsList = extractItems(authorsQuery.data);

    const authorsByBook = new Map();
    bookAuthorsList.forEach((link) => {
      const current = authorsByBook.get(link.bookId) ?? [];
      current.push({ id: link.authorId, name: link.authorName });
      authorsByBook.set(link.bookId, current);
    });

    const bookMap = new Map();
    booksList.forEach((book) => {
      bookMap.set(book.id, {
        ...book,
        authors: authorsByBook.get(book.id) ?? [],
      });
    });

    return rawReservations
      .map((reservation) => {
        const book = bookMap.get(reservation.bookId) ?? {
          id: reservation.bookId,
          title: reservation.bookTitle || 'Sách trong thư viện',
          authors: [],
          coverImageUrl: null,
        };
        const statusKey = normalizeReservationStatus(reservation);
        return {
          ...reservation,
          book,
          statusKey,
        };
      })
      .sort((a, b) => new Date(b.reservationDate || b.createdAt) - new Date(a.reservationDate || a.createdAt));
  }, [reservationsQuery.data, booksQuery.data, authorsQuery.data]);

  const counts = useMemo(() => {
    const summary = {
      total: items.length,
      waiting: 0,
      ready: 0,
      expired: 0,
      cancelled: 0,
      completed: 0,
    };
    items.forEach((item) => {
      if (summary[item.statusKey] !== undefined) {
        summary[item.statusKey] += 1;
      }
    });
    return summary;
  }, [items]);

  const isPending = isAuthenticated && (reservationsQuery.isPending || booksQuery.isPending);

  return {
    items,
    reservations: items,
    counts,
    isAuthenticated,
    isPending,
    isLoading: isPending,
    isError: Boolean(reservationsQuery.error),
    error: reservationsQuery.error,
    refetch: reservationsQuery.refetch,
  };
}

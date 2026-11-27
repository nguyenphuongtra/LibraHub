import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../hooks/useAuth';
import { reservationsApi } from '../api/reservationsApi';

const ACTIVE_STATUSES = new Set(['Waiting', 'ReadyForPickup']);

const PAGE_SIZE = 50;
const toArray = (payload) => Array.isArray(payload) ? payload : Array.isArray(payload?.items) ? payload.items : [];

async function fetchAllMine(signal) {
  const first = await reservationsApi.getMine({ page: 1, pageSize: PAGE_SIZE }, { signal });
  const pages = [first];
  for (let page = 2; page <= (first.totalPages ?? 1); page += 1) {
    pages.push(await reservationsApi.getMine({ page, pageSize: PAGE_SIZE }, { signal }));
  }
  return pages.flatMap((result) => result.items ?? []);
}

export function useMyReservations() {
  const { user, isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['reservations', 'mine', user?.id],
    queryFn: ({ signal }) => fetchAllMine(signal),
    enabled: isAuthenticated && user?.role === 'Member',
  });
}

/** Id các sách mà người dùng hiện tại đang đặt trước (để khóa nút "Đặt trước"). */
export function useActiveReservationBookIds() {
  const { user, isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['reservations', 'mine', user?.id],
    queryFn: ({ signal }) => fetchAllMine(signal),
    enabled: isAuthenticated && user?.role === 'Member',
    select: (reservations) =>
      new Set(
        toArray(reservations)
          .filter((reservation) => ACTIVE_STATUSES.has(reservation.status))
          .map((reservation) => reservation.bookId),
      ),
  });
}

/** Đặt trước đang còn hiệu lực của người dùng cho một cuốn sách (hoặc null). */
export function useMyReservationForBook(bookId) {
  const { user, isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['reservations', 'mine', user?.id],
    queryFn: ({ signal }) => fetchAllMine(signal),
    enabled: isAuthenticated && user?.role === 'Member' && Boolean(bookId),
    select: (reservations) =>
      toArray(reservations).find(
        (reservation) => reservation.bookId === bookId && ACTIVE_STATUSES.has(reservation.status),
      ) ?? null,
  });
}

export function useReserveBook() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ bookId }) => reservationsApi.create({ bookId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reservations'] });
      queryClient.invalidateQueries({ queryKey: ['book-detail', 'copies'] });
    },
  });
}

export function useCancelReservation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => reservationsApi.cancel(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reservations'] });
      queryClient.invalidateQueries({ queryKey: ['book-detail', 'copies'] });
    },
  });
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../hooks/useAuth';
import { reservationsApi } from '../api/reservationsApi';

// Backend tạo đặt trước với Status = "Waiting"; chỉ trạng thái này còn hiệu lực trong hàng chờ.
const ACTIVE_STATUS = 'Waiting';

const toArray = (payload) =>
  Array.isArray(payload) ? payload : Array.isArray(payload?.items) ? payload.items : [];

/** Id các sách mà người dùng hiện tại đang đặt trước (để khóa nút "Đặt trước"). */
export function useActiveReservationBookIds() {
  const { user, isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['reservations', 'mine', user?.id],
    queryFn: ({ signal }) => reservationsApi.getAll({ userId: user.id }, { signal }),
    enabled: isAuthenticated && Boolean(user?.id),
    select: (reservations) =>
      new Set(
        toArray(reservations)
          .filter((reservation) => reservation.status === ACTIVE_STATUS)
          .map((reservation) => reservation.bookId),
      ),
  });
}

/** Đặt trước đang còn hiệu lực của người dùng cho một cuốn sách (hoặc null). */
export function useMyReservationForBook(bookId) {
  const { user, isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['reservations', 'mine', user?.id],
    queryFn: ({ signal }) => reservationsApi.getAll({ userId: user.id }, { signal }),
    enabled: isAuthenticated && Boolean(user?.id),
    select: (reservations) =>
      toArray(reservations).find(
        (reservation) => reservation.bookId === bookId && reservation.status === ACTIVE_STATUS,
      ) ?? null,
  });
}

export function useReserveBook() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ bookId }) => reservationsApi.create({ userId: user.id, bookId }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['reservations'] }),
  });
}

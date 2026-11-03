import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../hooks/useAuth';
import { reservationsApi } from '../api/reservationsApi';

// Backend tạo đặt trước với Status = "Waiting"; chỉ trạng thái này còn hiệu lực trong hàng chờ.
const ACTIVE_STATUS = 'Waiting';

/** Id các sách mà người dùng hiện tại đang đặt trước (để khóa nút "Đặt trước"). */
export function useActiveReservationBookIds() {
  const { user, isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['reservations', 'mine', user?.id],
    queryFn: ({ signal }) => reservationsApi.getAll({ userId: user.id }, { signal }),
    enabled: isAuthenticated && Boolean(user?.id),
    select: (reservations) =>
      new Set(
        reservations
          .filter((reservation) => reservation.status === ACTIVE_STATUS)
          .map((reservation) => reservation.bookId),
      ),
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

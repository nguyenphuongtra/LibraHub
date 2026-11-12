import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../hooks/useAuth';
import { reviewsApi } from '../api/reviewsApi';

export function useCreateReview(bookId) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ rating, comment }) =>
      reviewsApi.create({ userId: user.id, bookId, rating, comment: comment || null }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      queryClient.invalidateQueries({ queryKey: ['catalog', 'reviews'] });
    },
  });
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../hooks/useAuth';
import { renewalsApi } from '../api/renewalsApi';

const PAGE_SIZE = 50;

async function getAllMine(signal) {
  const first = await renewalsApi.getMine({ page: 1, pageSize: PAGE_SIZE }, { signal });
  const pages = [first];
  for (let page = 2; page <= (first.totalPages ?? 1); page += 1) {
    pages.push(await renewalsApi.getMine({ page, pageSize: PAGE_SIZE }, { signal }));
  }
  return pages.flatMap((result) => result.items ?? []);
}

export function useRenewals() {
  const { isAuthenticated, user } = useAuth();
  return useQuery({
    queryKey: ['renewals', 'mine', user?.id],
    queryFn: ({ signal }) => getAllMine(signal),
    enabled: isAuthenticated && user?.role === 'Member',
  });
}

export function useCreateRenewal() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (payload) => renewalsApi.create(payload),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['renewals', 'mine'] });
      client.invalidateQueries({ queryKey: ['borrowings', 'mine'] });
    },
  });
}

export function useReviewRenewal() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => renewalsApi.review(id, payload),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['renewalRequests', 'staff'] });
      client.invalidateQueries({ queryKey: ['borrowings'] });
    },
  });
}

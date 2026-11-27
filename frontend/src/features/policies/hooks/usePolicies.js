import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { borrowingPoliciesApi } from '../../finance/api/borrowingPoliciesApi';
import { finePoliciesApi } from '../../finance/api/finePoliciesApi';
import { membershipsApi } from '../../finance/api/membershipsApi';

export function useMembershipOptions() {
  return useQuery({ queryKey: ['admin', 'policy-memberships'], queryFn: ({ signal }) => membershipsApi.getAll({ page: 1, pageSize: 50 }, { signal }) });
}

export function useBorrowingPolicies({ page, pageSize, membershipId, status }) {
  return useQuery({ queryKey: ['admin', 'borrowing-policies', { page, pageSize, membershipId, status }], queryFn: ({ signal }) => borrowingPoliciesApi.getAll({ page, pageSize, membershipId, status }, { signal }), placeholderData: (prev) => prev });
}

export function useFinePolicies({ page, pageSize, membershipId, status, fineType }) {
  return useQuery({ queryKey: ['admin', 'fine-policies', { page, pageSize, membershipId, status, fineType }], queryFn: ({ signal }) => finePoliciesApi.getAll({ page, pageSize, membershipId, status, fineType }, { signal }), placeholderData: (prev) => prev });
}

function useSavePolicy({ key, api }) {
  const client = useQueryClient();
  return useMutation({ mutationFn: ({ id, payload }) => id ? api.update(id, payload) : api.create(payload), onSuccess: () => client.invalidateQueries({ queryKey: ['admin', key] }) });
}

function useRemovePolicy({ key, api }) {
  const client = useQueryClient();
  return useMutation({ mutationFn: (id) => api.remove(id), onSuccess: () => client.invalidateQueries({ queryKey: ['admin', key] }) });
}

export const useSaveBorrowingPolicy = () => useSavePolicy({ key: 'borrowing-policies', api: borrowingPoliciesApi });
export const useRemoveBorrowingPolicy = () => useRemovePolicy({ key: 'borrowing-policies', api: borrowingPoliciesApi });
export const useSaveFinePolicy = () => useSavePolicy({ key: 'fine-policies', api: finePoliciesApi });
export const useRemoveFinePolicy = () => useRemovePolicy({ key: 'fine-policies', api: finePoliciesApi });

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { rolesApi } from '../api/rolesApi';
import { usersApi } from '../api/usersApi';

export function useRoles() {
  return useQuery({ queryKey: ['admin', 'roles'], queryFn: ({ signal }) => rolesApi.getAll({ signal }) });
}

export function useRoleUserCounts(roles = []) {
  return useQuery({
    queryKey: ['admin', 'role-user-counts', roles.map((role) => role.name)],
    enabled: roles.length > 0,
    queryFn: async ({ signal }) => {
      const counts = await Promise.all(roles.map(async (role) => {
        const page = await usersApi.getAll({ role: role.name, pageNumber: 1, pageSize: 1 }, { signal });
        return [role.id, page.totalCount ?? 0];
      }));
      return Object.fromEntries(counts);
    },
  });
}

export function useSaveRole() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => id ? rolesApi.update(id, payload) : rolesApi.create(payload),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['admin', 'roles'] });
      await client.invalidateQueries({ queryKey: ['admin', 'role-user-counts'] });
    },
  });
}

export function useDeleteRole() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id) => rolesApi.remove(id),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['admin', 'roles'] });
      await client.invalidateQueries({ queryKey: ['admin', 'role-user-counts'] });
    },
  });
}

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../hooks/useAuth';
import { notificationsApi } from '../api/notificationsApi';

export const NOTIFICATIONS_KEY = ['notifications'];

export function useNotifications({ userId, isRead, pageNumber = 1, pageSize = 10, enabled = true } = {}) {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: [...NOTIFICATIONS_KEY, 'list', { userId: userId || null, isRead: isRead ?? null, pageNumber, pageSize }],
    queryFn: ({ signal }) => notificationsApi.getAll({ userId, isRead, pageNumber, pageSize }, { signal }),
    enabled: isAuthenticated && enabled,
    placeholderData: keepPreviousData,
  });
}

export function useNotificationSummary({ userId, enabled = true } = {}) {
  const { isAuthenticated } = useAuth();

  const totalQuery = useQuery({
    queryKey: [...NOTIFICATIONS_KEY, 'count', { userId: userId || null, isRead: null }],
    queryFn: ({ signal }) => notificationsApi.getAll({ userId, pageNumber: 1, pageSize: 1 }, { signal }),
    enabled: isAuthenticated && enabled,
  });

  const unreadQuery = useQuery({
    queryKey: [...NOTIFICATIONS_KEY, 'count', { userId: userId || null, isRead: false }],
    queryFn: ({ signal }) => notificationsApi.getAll({ userId, isRead: false, pageNumber: 1, pageSize: 1 }, { signal }),
    enabled: isAuthenticated && enabled,
  });

  const total = totalQuery.data?.totalCount ?? 0;
  const unread = unreadQuery.data?.totalCount ?? 0;
  const read = Math.max(0, total - unread);

  return {
    total,
    unread,
    read,
    isPending: totalQuery.isPending || unreadQuery.isPending,
  };
}

export function useUnreadNotificationCount() {
  const { user, isAuthenticated } = useAuth();
  return useQuery({
    queryKey: [...NOTIFICATIONS_KEY, 'count', { userId: user?.id || null, isRead: false }],
    queryFn: ({ signal }) =>
      notificationsApi.getAll({ userId: user?.id, isRead: false, pageNumber: 1, pageSize: 1 }, { signal }),
    enabled: isAuthenticated && Boolean(user?.id),
    staleTime: 30_000,
    select: (data) => data?.totalCount ?? 0,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => notificationsApi.markAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId) => notificationsApi.markAllAsRead(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
    },
  });
}

export function useCreateNotification() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => notificationsApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
    },
  });
}

export function useUpdateNotification() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => notificationsApi.update(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
    },
  });
}

export function useDeleteNotification() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => notificationsApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
    },
  });
}

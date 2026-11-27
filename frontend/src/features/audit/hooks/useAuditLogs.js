import { useQuery } from '@tanstack/react-query';
import { auditLogsApi } from '../api/auditLogsApi';

export function useAuditLogs(filters) {
  return useQuery({
    queryKey: ['admin', 'audit-logs', filters],
    queryFn: ({ signal }) => auditLogsApi.getAll(filters, { signal }),
    placeholderData: (previous) => previous,
  });
}

export function useAuditLog(id) {
  return useQuery({
    queryKey: ['admin', 'audit-log', id],
    queryFn: ({ signal }) => auditLogsApi.getById(id, { signal }),
    enabled: Boolean(id),
  });
}

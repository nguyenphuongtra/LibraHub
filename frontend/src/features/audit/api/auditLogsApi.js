import { api } from "../../../lib/axios";

export const auditLogsApi = {
  getAll: async (
    { userId, entityName, entityId, action, from, to, page, pageSize } = {},
    { signal } = {},
  ) =>
    (
      await api.get("/api/AuditLogs", {
        params: {
          userId,
          entityName,
          entityId,
          action,
          from,
          to,
          page,
          pageSize,
        },
        signal,
      })
    ).data,
  getById: async (id, { signal } = {}) =>
    (await api.get(`/api/AuditLogs/${encodeURIComponent(id)}`, { signal }))
      .data,
};

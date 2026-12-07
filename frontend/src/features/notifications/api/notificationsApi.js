import { api } from "../../../lib/axios";

export const notificationsApi = {
  getAll: async ({ userId, isRead, pageNumber = 1, pageSize = 10 } = {}, { signal } = {}) =>
    (
      await api.get("/api/Notifications", {
        params: {
          ...(userId ? { userId } : {}),
          ...(typeof isRead === "boolean" ? { isRead } : {}),
          pageNumber,
          pageSize,
        },
        signal,
      })
    ).data,
  getById: async (id, { signal } = {}) =>
    (await api.get(`/api/Notifications/${encodeURIComponent(id)}`, { signal }))
      .data,
  create: async (payload) =>
    (await api.post("/api/Notifications", payload)).data,
  update: async (id, payload) =>
    (await api.put(`/api/Notifications/${encodeURIComponent(id)}`, payload))
      .data,
  remove: async (id) => {
    await api.delete(`/api/Notifications/${encodeURIComponent(id)}`);
  },
  markAsRead: async (id) =>
    (await api.put(`/api/Notifications/${encodeURIComponent(id)}/read`)).data,
  markAllAsRead: async (userId) =>
    (
      await api.put("/api/Notifications/read-all", undefined, {
        params: { userId },
      })
    ).data,
};

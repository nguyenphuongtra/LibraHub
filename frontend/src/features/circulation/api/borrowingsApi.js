import { api } from "../../../lib/axios";

export const borrowingsApi = {
  getAll: async ({ userId, page, pageSize } = {}, { signal } = {}) =>
    (await api.get("/api/Borrowings", { params: { userId, page, pageSize }, signal })).data,
  getById: async (id, { signal } = {}) =>
    (await api.get(`/api/Borrowings/${encodeURIComponent(id)}`, { signal }))
      .data,
  create: async (payload) =>
    (await api.post("/api/Borrowings", payload)).data.data,
  update: async (id, payload) =>
    (await api.put(`/api/Borrowings/${encodeURIComponent(id)}`, payload)).data
      .data,
  remove: async (id) => {
    await api.delete(`/api/Borrowings/${encodeURIComponent(id)}`);
  },
  returnCopy: async (id, bookCopyId, payload) =>
    (
      await api.post(
        `/api/Borrowings/${encodeURIComponent(id)}/copies/${encodeURIComponent(bookCopyId)}/return`,
        payload,
      )
    ).data.data,
  requestRenewal: async (id, payload = {}) =>
    (
      await api.post(
        `/api/Borrowings/${encodeURIComponent(id)}/renew-request`,
        payload,
      )
    ).data.data,
};

import { api } from "../../../lib/axios";

export const borrowingsApi = {
  // The backend scopes Member results from the JWT. Do not accept a caller supplied userId here.
  getMine: async ({ page = 1, pageSize = 20 } = {}, { signal } = {}) =>
    (await api.get("/api/Borrowings", { params: { page, pageSize }, signal })).data,
  getAll: async ({ userId, page = 1, pageSize = 50 } = {}, { signal } = {}) =>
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
  startVnPayReturn: async (id, bookCopyId, payload) =>
    (await api.post(`/api/Borrowings/${encodeURIComponent(id)}/copies/${encodeURIComponent(bookCopyId)}/return/vnpay`, payload)).data,
  previewReturn: async (id, items, { signal } = {}) =>
    (await api.post(`/api/Borrowings/${encodeURIComponent(id)}/return-preview`, { items }, { signal })).data,
};

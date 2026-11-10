import { api } from "../../../lib/axios";

export const booksApi = {
  getAll: async (
    { keyword, categoryId, publisherId, page = 1, pageSize = 100 } = {},
    { signal } = {},
  ) => {
    const { data } = await api.get("/api/Books", {
      params: { keyword, categoryId, publisherId, page, pageSize },
      signal,
    });
    return Array.isArray(data) ? data : (data?.items ?? []);
  },
  getById: async (id, { signal } = {}) =>
    (await api.get(`/api/Books/${encodeURIComponent(id)}`, { signal })).data,
  create: async (payload) => (await api.post("/api/Books", payload)).data.data,
  update: async (id, payload) =>
    (await api.put(`/api/Books/${encodeURIComponent(id)}`, payload)).data.data,
  remove: async (id) => {
    await api.delete(`/api/Books/${encodeURIComponent(id)}`);
  },
};

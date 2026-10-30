import { api } from "../../../lib/axios";

export const categoriesApi = {
  getAll: async ({ signal } = {}) =>
    (await api.get("/api/Category", { signal })).data,
  getById: async (id, { signal } = {}) =>
    (await api.get(`/api/Category/${encodeURIComponent(id)}`, { signal })).data,
  create: async (payload) =>
    (await api.post("/api/Category", payload)).data.data,
  update: async (id, payload) =>
    (await api.put(`/api/Category/${encodeURIComponent(id)}`, payload)).data
      .data,
  remove: async (id) => {
    await api.delete(`/api/Category/${encodeURIComponent(id)}`);
  },
};

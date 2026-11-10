import { api } from '../../../lib/axios';

export const reviewsApi = {
  getAll: async ({ userId, bookId, page = 1, pageSize = 100 } = {}, { signal } = {}) => {
    const { data } = await api.get('/api/Reviews', {
      params: { userId, bookId, page, pageSize },
      signal,
    });
    return Array.isArray(data) ? data : (data?.items ?? []);
  },
  getById: async (id, { signal } = {}) =>
    (await api.get(`/api/Reviews/${encodeURIComponent(id)}`, { signal })).data,
  create: async (payload) => (await api.post('/api/Reviews', payload)).data.data,
  update: async (id, payload) =>
    (await api.put(`/api/Reviews/${encodeURIComponent(id)}`, payload)).data.data,
  remove: async (id) => {
    await api.delete(`/api/Reviews/${encodeURIComponent(id)}`);
  },
};

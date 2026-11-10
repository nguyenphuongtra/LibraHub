import { api } from '../../../lib/axios';

export const bookCopiesApi = {
  getAll: async ({ bookId, page = 1, pageSize = 100 } = {}, { signal } = {}) => {
    const { data } = await api.get('/api/BookCopies', {
      params: { bookId, page, pageSize },
      signal,
    });
    return Array.isArray(data) ? data : (data?.items ?? []);
  },
  getById: async (id, { signal } = {}) =>
    (await api.get(`/api/BookCopies/${encodeURIComponent(id)}`, { signal })).data,
  create: async (payload) => (await api.post('/api/BookCopies', payload)).data.data,
  update: async (id, payload) =>
    (await api.put(`/api/BookCopies/${encodeURIComponent(id)}`, payload)).data.data,
  remove: async (id) => {
    await api.delete(`/api/BookCopies/${encodeURIComponent(id)}`);
  },
};

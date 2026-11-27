import { api } from '../../../lib/axios';

export const bookCopiesApi = {
  getAll: async ({ bookId, keyword, status, locationId, page = 1, pageSize = 20 } = {}, { signal } = {}) =>
    (await api.get('/api/BookCopies', { params: { bookId, keyword, status, locationId, page, pageSize }, signal })).data,
  getById: async (id, { signal } = {}) =>
    (await api.get(`/api/BookCopies/${encodeURIComponent(id)}`, { signal })).data,
  create: async (payload) => (await api.post('/api/BookCopies', payload)).data.data,
  update: async (id, payload) =>
    (await api.put(`/api/BookCopies/${encodeURIComponent(id)}`, payload)).data.data,
  remove: async (id) => {
    await api.delete(`/api/BookCopies/${encodeURIComponent(id)}`);
  },
};

import { api } from '../../../lib/axios';

export const bookCopiesApi = {
  getAll: async ({ bookId } = {}, { signal } = {}) =>
    (await api.get('/api/BookCopies', { params: { bookId }, signal })).data,
  getById: async (id, { signal } = {}) =>
    (await api.get(`/api/BookCopies/${encodeURIComponent(id)}`, { signal })).data,
  create: async (payload) => (await api.post('/api/BookCopies', payload)).data.data,
  update: async (id, payload) =>
    (await api.put(`/api/BookCopies/${encodeURIComponent(id)}`, payload)).data.data,
  remove: async (id) => {
    await api.delete(`/api/BookCopies/${encodeURIComponent(id)}`);
  },
};

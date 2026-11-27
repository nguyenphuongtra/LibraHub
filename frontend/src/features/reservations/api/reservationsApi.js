import { api } from '../../../lib/axios';

export const reservationsApi = {
  getAll: async ({ userId, bookId, page = 1, pageSize = 50 } = {}, { signal } = {}) =>
    (await api.get('/api/Reservations', { params: { userId, bookId, page, pageSize }, signal })).data,
  getMine: async ({ page = 1, pageSize = 50 } = {}, { signal } = {}) =>
    (await api.get('/api/Reservations', { params: { page, pageSize }, signal })).data,
  getById: async (id, { signal } = {}) =>
    (await api.get(`/api/Reservations/${encodeURIComponent(id)}`, { signal })).data,
  create: async (payload) => (await api.post('/api/Reservations', payload)).data.data,
  update: async (id, payload) =>
    (await api.put(`/api/Reservations/${encodeURIComponent(id)}`, payload)).data.data,
  cancel: async (id) =>
    (await api.post(`/api/Reservations/${encodeURIComponent(id)}/cancel`)).data,
  remove: async (id) => {
    await api.delete(`/api/Reservations/${encodeURIComponent(id)}`);
  },
};

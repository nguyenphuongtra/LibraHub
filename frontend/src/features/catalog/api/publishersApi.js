import { api } from '../../../lib/axios';

export const publishersApi = {
  getAll: async ({ keyword } = {}, { signal } = {}) =>
    (await api.get('/api/Publishers', { params: { keyword }, signal })).data,
  getById: async (id, { signal } = {}) =>
    (await api.get(`/api/Publishers/${encodeURIComponent(id)}`, { signal })).data,
  create: async (payload) => (await api.post('/api/Publishers', payload)).data.data,
  update: async (id, payload) =>
    (await api.put(`/api/Publishers/${encodeURIComponent(id)}`, payload)).data.data,
  remove: async (id) => {
    await api.delete(`/api/Publishers/${encodeURIComponent(id)}`);
  },
};

import { api } from '../../../lib/axios';

export const authorsApi = {
  getAll: async ({ keyword, nationality } = {}, { signal } = {}) =>
    (await api.get('/api/Authors', { params: { keyword, nationality }, signal })).data,
  getById: async (id, { signal } = {}) =>
    (await api.get(`/api/Authors/${encodeURIComponent(id)}`, { signal })).data,
  create: async (payload) => (await api.post('/api/Authors', payload)).data.data,
  update: async (id, payload) =>
    (await api.put(`/api/Authors/${encodeURIComponent(id)}`, payload)).data.data,
  remove: async (id) => {
    await api.delete(`/api/Authors/${encodeURIComponent(id)}`);
  },
};

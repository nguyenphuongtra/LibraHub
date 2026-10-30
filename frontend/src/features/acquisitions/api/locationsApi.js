import { api } from '../../../lib/axios';

export const locationsApi = {
  getAll: async ({ signal } = {}) =>
    (await api.get('/api/Locations', { signal })).data,
  getById: async (id, { signal } = {}) =>
    (await api.get(`/api/Locations/${encodeURIComponent(id)}`, { signal })).data,
  create: async (payload) => (await api.post('/api/Locations', payload)).data,
  update: async (id, payload) =>
    (await api.put(`/api/Locations/${encodeURIComponent(id)}`, payload)).data,
  remove: async (id) => {
    await api.delete(`/api/Locations/${encodeURIComponent(id)}`);
  },
};

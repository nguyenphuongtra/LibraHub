import { api } from '../../../lib/axios';

export const suppliersApi = {
  getAll: async ({ signal } = {}) =>
    (await api.get('/api/Suppliers', { signal })).data,
  getById: async (id, { signal } = {}) =>
    (await api.get(`/api/Suppliers/${encodeURIComponent(id)}`, { signal })).data,
  create: async (payload) => (await api.post('/api/Suppliers', payload)).data,
  update: async (id, payload) =>
    (await api.put(`/api/Suppliers/${encodeURIComponent(id)}`, payload)).data,
  remove: async (id) => {
    await api.delete(`/api/Suppliers/${encodeURIComponent(id)}`);
  },
};

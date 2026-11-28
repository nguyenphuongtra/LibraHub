import { api } from '../../../lib/axios';

export const importReceiptsApi = {
  getAll: async ({ signal } = {}) =>
    (await api.get('/api/ImportReceipts', { signal })).data,
  getById: async (id, { signal } = {}) =>
    (await api.get(`/api/ImportReceipts/${encodeURIComponent(id)}`, { signal })).data,
  create: async (payload) => (await api.post('/api/ImportReceipts', payload)).data,
  update: async (id, payload) =>
    (await api.put(`/api/ImportReceipts/${encodeURIComponent(id)}`, payload)).data,
  confirm: async (id) => (await api.post(`/api/ImportReceipts/${encodeURIComponent(id)}/confirm`)).data,
  remove: async (id) => { await api.delete(`/api/ImportReceipts/${encodeURIComponent(id)}`); },
  remove: async (id) => {
    await api.delete(`/api/ImportReceipts/${encodeURIComponent(id)}`);
  },
};

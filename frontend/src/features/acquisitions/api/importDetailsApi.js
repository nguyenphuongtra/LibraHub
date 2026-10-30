import { api } from '../../../lib/axios';

export const importDetailsApi = {
  getAll: async ({ importReceiptId } = {}, { signal } = {}) =>
    (await api.get('/api/ImportDetails', { params: { importReceiptId }, signal })).data,
  getById: async (id, { signal } = {}) =>
    (await api.get(`/api/ImportDetails/${encodeURIComponent(id)}`, { signal })).data,
  create: async (payload) => (await api.post('/api/ImportDetails', payload)).data,
  update: async (id, payload) =>
    (await api.put(`/api/ImportDetails/${encodeURIComponent(id)}`, payload)).data,
  remove: async (id) => {
    await api.delete(`/api/ImportDetails/${encodeURIComponent(id)}`);
  },
};

import { api } from '../../../lib/axios';

export const finePoliciesApi = {
  getAll: async ({ membershipId, status, fineType, page, pageSize } = {}, { signal } = {}) =>
    (await api.get('/api/FinePolicies', { params: { membershipId, status, fineType, page, pageSize }, signal })).data,
  getById: async (id, { signal } = {}) =>
    (await api.get(`/api/FinePolicies/${encodeURIComponent(id)}`, { signal })).data,
  create: async (payload) => (await api.post('/api/FinePolicies', payload)).data,
  update: async (id, payload) =>
    (await api.put(`/api/FinePolicies/${encodeURIComponent(id)}`, payload)).data,
  remove: async (id) => {
    await api.delete(`/api/FinePolicies/${encodeURIComponent(id)}`);
  },
};

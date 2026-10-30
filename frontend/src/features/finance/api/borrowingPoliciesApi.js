import { api } from '../../../lib/axios';

export const borrowingPoliciesApi = {
  getAll: async ({ membershipId, status, page, pageSize } = {}, { signal } = {}) =>
    (await api.get('/api/BorrowingPolicies', { params: { membershipId, status, page, pageSize }, signal })).data,
  getById: async (id, { signal } = {}) =>
    (await api.get(`/api/BorrowingPolicies/${encodeURIComponent(id)}`, { signal })).data,
  create: async (payload) => (await api.post('/api/BorrowingPolicies', payload)).data,
  update: async (id, payload) =>
    (await api.put(`/api/BorrowingPolicies/${encodeURIComponent(id)}`, payload)).data,
  remove: async (id) => {
    await api.delete(`/api/BorrowingPolicies/${encodeURIComponent(id)}`);
  },
};

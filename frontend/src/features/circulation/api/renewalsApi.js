import { api } from '../../../lib/axios';

export const renewalsApi = {
  getMine: async ({ page = 1, pageSize = 50 } = {}, { signal } = {}) =>
    (await api.get('/api/RenewalRequests', { params: { page, pageSize }, signal })).data,
  getAll: async ({ userId, status, borrowingDetailId, page = 1, pageSize = 50 } = {}, { signal } = {}) =>
    (await api.get('/api/RenewalRequests', { params: { userId, status, borrowingDetailId, page, pageSize }, signal })).data,
  getFeePreview: async (borrowingDetailId, { signal } = {}) =>
    (await api.get(`/api/RenewalRequests/fee-preview/${encodeURIComponent(borrowingDetailId)}`, { signal })).data,
  create: async (payload) => (await api.post('/api/RenewalRequests', payload)).data.data,
  review: async (id, payload) =>
    (await api.post(`/api/RenewalRequests/${encodeURIComponent(id)}/review`, payload)).data.data,
};

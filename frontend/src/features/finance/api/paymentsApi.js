import { api } from '../../../lib/axios';

export const paymentsApi = {
  getAll: async ({ userId, fineId, page, pageSize } = {}, { signal } = {}) =>
    (await api.get('/api/Payments', { params: { userId, fineId, page, pageSize }, signal })).data,
  getById: async (id, { signal } = {}) =>
    (await api.get(`/api/Payments/${encodeURIComponent(id)}`, { signal })).data,
  create: async (payload) => (await api.post('/api/Payments', payload)).data,
  createVnPay: async (payload) => (await api.post('/api/Payments/vnpay', payload)).data,
  void: async (id, payload) => {
    await api.post(`/api/Payments/${encodeURIComponent(id)}/void`, payload);
  },
};

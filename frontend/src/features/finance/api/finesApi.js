import { api } from '../../../lib/axios';

export const finesApi = {
  getAll: async ({ userId, borrowingDetailId, status, page, pageSize } = {}, { signal } = {}) =>
    (await api.get('/api/Fines', { params: { userId, borrowingDetailId, status, page, pageSize }, signal })).data,
  getById: async (id, { signal } = {}) =>
    (await api.get(`/api/Fines/${encodeURIComponent(id)}`, { signal })).data,
  getMyOverdue: async ({ signal } = {}) =>
    (await api.get('/api/Fines/my-overdue', { signal })).data,
  create: async (payload) => (await api.post('/api/Fines', payload)).data,
  update: async (id, payload) =>
    (await api.put(`/api/Fines/${encodeURIComponent(id)}`, payload)).data,
  waive: async (id, payload) => {
    await api.post(`/api/Fines/${encodeURIComponent(id)}/waive`, payload);
  },
  // payload: { reason } (ReasonRequest); Axios DELETE body nằm trong config.data.
  remove: async (id, payload) => {
    await api.delete(`/api/Fines/${encodeURIComponent(id)}`, { data: payload });
  },
};

import { api } from '../../../lib/axios';

export const membershipsApi = {
  getAll: async ({ page, pageSize } = {}, { signal } = {}) =>
    (await api.get('/api/Memberships', { params: { page, pageSize }, signal })).data,
  getById: async (id, { signal } = {}) =>
    (await api.get(`/api/Memberships/${encodeURIComponent(id)}`, { signal })).data,
  create: async (payload) => (await api.post('/api/Memberships', payload)).data,
  update: async (id, payload) =>
    (await api.put(`/api/Memberships/${encodeURIComponent(id)}`, payload)).data,
  remove: async (id) => {
    await api.delete(`/api/Memberships/${encodeURIComponent(id)}`);
  },
  assignUserMembership: async (userId, payload) => {
    await api.put(`/api/Memberships/users/${encodeURIComponent(userId)}`, payload);
  },
};

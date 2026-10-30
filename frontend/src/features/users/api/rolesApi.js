import { api } from '../../../lib/axios';

export const rolesApi = {
  getAll: async ({ signal } = {}) =>
    (await api.get('/api/Roles', { signal })).data,
  getById: async (id, { signal } = {}) =>
    (await api.get(`/api/Roles/${encodeURIComponent(id)}`, { signal })).data,
  create: async (payload) => (await api.post('/api/Roles', payload)).data,
  update: async (id, payload) =>
    (await api.put(`/api/Roles/${encodeURIComponent(id)}`, payload)).data,
  remove: async (id) => {
    await api.delete(`/api/Roles/${encodeURIComponent(id)}`);
  },
  // Trả toàn bộ { message, userId, role }, không unwrap .data lần hai.
  assignUserRole: async (userId, payload) =>
    (await api.put(`/api/Roles/users/${encodeURIComponent(userId)}`, payload)).data,
};

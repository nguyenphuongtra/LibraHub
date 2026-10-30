import { api } from '../../../lib/axios';

export const usersApi = {
  getAll: async ({ signal } = {}) =>
    (await api.get('/api/Users', { signal })).data,
  getById: async (id, { signal } = {}) =>
    (await api.get(`/api/Users/${encodeURIComponent(id)}`, { signal })).data,
  update: async (id, payload) =>
    (await api.put(`/api/Users/${encodeURIComponent(id)}`, payload)).data.data,
  remove: async (id) => {
    await api.delete(`/api/Users/${encodeURIComponent(id)}`);
  },
  changePassword: async (id, payload) =>
    (await api.put(`/api/Users/${encodeURIComponent(id)}/change-password`, payload)).data.data,
};

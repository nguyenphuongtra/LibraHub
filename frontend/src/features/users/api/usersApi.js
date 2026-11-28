import { api } from '../../../lib/axios';

export const usersApi = {
  getAll: async ({ pageNumber = 1, pageSize = 50, role, searchTerm, isActive } = {}, { signal } = {}) =>
    (await api.get('/api/Users', { params: { pageNumber, pageSize, role, searchTerm, isActive }, signal })).data,
  getById: async (id, { signal } = {}) =>
    (await api.get(`/api/Users/${encodeURIComponent(id)}`, { signal })).data,
  create: async (payload) => (await api.post('/api/Users', payload)).data,
  update: async (id, payload) =>
    (await api.put(`/api/Users/${encodeURIComponent(id)}`, payload)).data.data,
  remove: async (id) => {
    await api.delete(`/api/Users/${encodeURIComponent(id)}`);
  },
  uploadAvatar: async (id, file, { signal, onUploadProgress } = {}) => {
    const formData = new FormData();
    formData.append('File', file);
    return (await api.post(`/api/Users/${encodeURIComponent(id)}/avatar`, formData, { signal, onUploadProgress })).data.data;
  },
  changePassword: async (id, payload) =>
    (await api.put(`/api/Users/${encodeURIComponent(id)}/change-password`, payload)).data.data,
};

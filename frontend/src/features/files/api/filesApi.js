import { api } from '../../../lib/axios';

export const filesApi = {
  upload: async (file, { signal, onUploadProgress } = {}) => {
    const formData = new FormData();
    formData.append('File', file);
    return (await api.post('/api/files', formData, { signal, onUploadProgress })).data;
  },
  download: async (id, { signal } = {}) => {
    const response = await api.get(`/api/files/${encodeURIComponent(id)}`, {
      responseType: 'blob',
      signal,
    });
    return { blob: response.data, headers: response.headers };
  },
};

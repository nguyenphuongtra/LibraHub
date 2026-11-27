import { api } from '../../../lib/axios';

export const fineAssessmentsApi = {
  getAll: async ({ userId, status, borrowingDetailId, page = 1, pageSize = 50 } = {}, { signal } = {}) =>
    (await api.get('/api/FineAssessments', {
      params: { userId, status, borrowingDetailId, page, pageSize },
      signal,
    })).data,
  getById: async (id, { signal } = {}) =>
    (await api.get('/api/FineAssessments/' + encodeURIComponent(id), { signal })).data,
  resolve: async (id, membershipId) =>
    (await api.post('/api/FineAssessments/' + encodeURIComponent(id) + '/resolve', null, {
      params: membershipId ? { membershipId } : {},
    })).data,
};

import { api } from '../../../lib/axios';

export const adminDashboardApi = {
  getOverview: async (year, { signal } = {}) =>
    (await api.get('/api/admin/dashboard', { params: { year }, signal })).data,
};

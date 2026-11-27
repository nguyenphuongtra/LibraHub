import { api } from '../../../lib/axios';

export const staffDashboardApi = {
  getOverview: async ({ signal } = {}) =>
    (await api.get('/api/staff/dashboard', { signal })).data,
};

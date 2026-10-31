import axios from 'axios';
import { env } from '../config/env';
import { getApiError } from '../utils/getApiError';
import { authSession } from './authSession';

export const api = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: env.apiTimeout,
  headers: { Accept: 'application/json' },
});

let refreshInFlight = null;
export async function renewSession() {
  const previous = authSession.get();
  if (!previous?.refreshToken) throw new Error('Không có phiên để làm mới.');
  if (!refreshInFlight) {
    refreshInFlight = api.post('/api/auth/refresh', { refreshToken: previous.refreshToken }, { skipAuth: true })
      .then(({ data }) => {
        // Ignore outdated refresh responses if a different account logged in.
        if (authSession.get()?.refreshToken !== previous.refreshToken) throw new Error('Phiên đã thay đổi.');
        const next = { ...previous, ...data };
        authSession.set(next);
        return next;
      })
      .catch((error) => {
        if (authSession.get()?.refreshToken === previous.refreshToken) authSession.clear();
        throw error;
      })
      .finally(() => { refreshInFlight = null; });
  }
  return refreshInFlight;
}

api.interceptors.request.use((config) => {
  const token = authSession.get()?.accessToken;
  if (token && !config.skipAuth) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && original && !original.skipAuth && !original._retried && authSession.get()?.refreshToken) {
      original._retried = true;
      try {
        // If another request already refreshed, retry with its newer token.
        const current = authSession.get();
        const sent = original.headers?.get?.('Authorization');
        const next = sent && sent !== `Bearer ${current.accessToken}` ? current : await renewSession();
        original.headers.set('Authorization', `Bearer ${next.accessToken}`);
        return await api(original);
      } catch { /* Return the original authorization failure. */ }
    }
    error.apiError = getApiError(error);
    return Promise.reject(error);
  },
);

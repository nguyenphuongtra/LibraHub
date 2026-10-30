const baseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');

if (baseUrl && !/^https?:\/\/[^/]+$/i.test(baseUrl)) {
  throw new Error('VITE_API_BASE_URL phải là origin HTTP(S), không bao gồm /api hoặc dấu / cuối.');
}

export const env = Object.freeze({
  apiBaseUrl: baseUrl,
  apiTimeout: 15000,
});

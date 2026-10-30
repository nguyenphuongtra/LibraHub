import { api } from "../../../lib/axios";

export const authApi = {
  login: async (payload) =>
    (await api.post("/api/auth/login", payload, { skipAuth: true })).data,
  register: async (payload) =>
    (await api.post("/api/auth/register", payload, { skipAuth: true })).data
      .data,
  refresh: async (refreshToken) =>
    (await api.post("/api/auth/refresh", { refreshToken }, { skipAuth: true }))
      .data,
  revoke: async (refreshToken) => {
    await api.post("/api/auth/revoke", { refreshToken }, { skipAuth: true });
  },
};

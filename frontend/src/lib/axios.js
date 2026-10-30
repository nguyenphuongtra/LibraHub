import axios from "axios";
import { env } from "../config/env";
import { getApiError } from "../utils/getApiError";
import { authSession } from "./authSession";

export const api = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: env.apiTimeout,
  headers: { Accept: "application/json" },
});

api.interceptors.request.use((config) => {
  const token = authSession.get()?.accessToken;
  if (token && !config.skipAuth)
    config.headers.set("Authorization", `Bearer ${token}`);
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    error.apiError = getApiError(error);
    const token = authSession.get()?.accessToken;
    if (
      error.response?.status === 401 &&
      token &&
      error.config?.headers?.get("Authorization") === `Bearer ${token}`
    ) {
      authSession.clear();
    }
    return Promise.reject(error);
  },
);

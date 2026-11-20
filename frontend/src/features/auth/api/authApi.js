import { api } from "../../../lib/axios";
export const authApi = {
  login: async payload => (await api.post("/api/auth/login",payload,{skipAuth:true})).data,
  googleLogin: async (idToken) => (await api.post("/api/auth/google",{idToken},{skipAuth:true})).data,
  register: async payload => (await api.post("/api/auth/register",payload,{skipAuth:true})).data.data,
  refresh: async refreshToken => (await api.post("/api/auth/refresh",{refreshToken},{skipAuth:true})).data,
  revoke: async refreshToken => {await api.post("/api/auth/revoke",{refreshToken},{skipAuth:true});},
  forgotPassword: async payload => (await api.post("/api/auth/forgot-password",payload,{skipAuth:true})).data,
  resetPassword: async payload => (await api.post("/api/auth/reset-password",payload,{skipAuth:true})).data,
};

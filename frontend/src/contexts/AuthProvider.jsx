import { useEffect, useSyncExternalStore } from 'react';
import { AuthContext } from './AuthContext';
import { authSession } from '../lib/authSession';
import { queryClient } from '../lib/queryClient';
import { authApi } from '../features/auth/api/authApi';

export default function AuthProvider({ children }) {
  const session = useSyncExternalStore(authSession.subscribe, authSession.get);

  useEffect(() => authSession.subscribe(() => {
    void queryClient.cancelQueries();
    queryClient.clear();
  }), []);

  async function login(payload) {
    const result = await authApi.login(payload);
    authSession.set(result);
    return result;
  }

  async function logout() {
    const refreshToken = authSession.get()?.refreshToken;
    authSession.clear();
    if (refreshToken) await authApi.revoke(refreshToken);
  }

  return (
    <AuthContext.Provider value={{ session, isAuthenticated: Boolean(session), login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

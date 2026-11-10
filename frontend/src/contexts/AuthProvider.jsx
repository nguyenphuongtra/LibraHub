import { useEffect, useSyncExternalStore } from 'react';
import { AuthContext } from './AuthContext';
import { authSession } from '../lib/authSession';
import { renewSession } from '../lib/axios';
import { queryClient } from '../lib/queryClient';
import { authApi } from '../features/auth/api/authApi';

export default function AuthProvider({ children }) {
  const session = useSyncExternalStore(authSession.subscribe, authSession.get);
  useEffect(() => authSession.subscribe(() => {
    void queryClient.cancelQueries();
    queryClient.clear();
  }), []);

  useEffect(() => {
    let active = true;
    // Restore the session from tab storage before rendering; refresh the access token near expiry.
    // Backend HttpOnly refresh-token cookies are preferred for production.
    const schedule = () => {
      const current = authSession.get();
      if (!current?.accessTokenExpiresAt || document.visibilityState !== 'visible') return;
      const delay = new Date(current.accessTokenExpiresAt).getTime() - Date.now() - 60_000;
      if (delay <= 0) void renewSession().catch(() => {});
      else return window.setTimeout(() => { if (active) void renewSession().catch(() => {}); }, delay);
    };
    let timer = schedule();
    const changed = () => { window.clearTimeout(timer); timer = schedule(); };
    const unsubscribe = authSession.subscribe(changed);
    document.addEventListener('visibilitychange', changed);
    return () => { active = false; window.clearTimeout(timer); unsubscribe(); document.removeEventListener('visibilitychange', changed); };
  }, []);

  async function login(payload) {
    const result = await authApi.login(payload);
    authSession.set(result);
    return result;
  }
  async function logout() {
    const refreshToken = authSession.get()?.refreshToken;
    authSession.clear();
    try { if (refreshToken) await authApi.revoke(refreshToken); }
    catch { /* Local logout is definitive; server revocation needs network access. */ }
  }
  return <AuthContext.Provider value={{
    session, user: session ? { id: session.userId, email: session.email, fullName: session.fullName, role: session.role } : null,
    isAuthenticated: Boolean(session?.accessToken), login, logout,
  }}>{children}</AuthContext.Provider>;
}

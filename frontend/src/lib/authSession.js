// Persist only for the lifetime of this browser tab so F5 does not log the user out.
// Note: sessionStorage is readable by JavaScript. A production-grade solution should
// move refresh tokens to Secure, HttpOnly, SameSite cookies on the backend.
const STORAGE_KEY = 'librahub.auth.session.v1';

function readStoredSession() {
  if (typeof window === 'undefined') return null;

  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (
      !parsed || typeof parsed !== 'object' ||
      typeof parsed.accessToken !== 'string' || !parsed.accessToken ||
      typeof parsed.refreshToken !== 'string' || !parsed.refreshToken ||
      typeof parsed.userId !== 'string' || !parsed.userId ||
      typeof parsed.accessTokenExpiresAt !== 'string'
    ) {
      window.sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    // Storage may be blocked or the existing payload may be corrupted.
    try { window.sessionStorage.removeItem(STORAGE_KEY); } catch { /* Unavailable. */ }
    return null;
  }
}

function storeSession(next) {
  if (typeof window === 'undefined') return;

  try {
    if (next) window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    else window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Keep in-memory authentication working when storage is disabled.
  }
}

let session = readStoredSession();
const listeners = new Set();

export const authSession = {
  get: () => session,
  set: (value) => {
    session = value;
    storeSession(value);
    listeners.forEach((fn) => fn());
  },
  clear: () => authSession.set(null),

  subscribe: (fn) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};
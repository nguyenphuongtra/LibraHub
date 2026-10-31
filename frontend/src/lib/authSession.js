let session = null;
const listeners = new Set();
export const authSession = {
  get: () => session,
  set: (value) => { session = value; listeners.forEach((fn) => fn()); },
  clear: () => authSession.set(null),
  subscribe: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
};

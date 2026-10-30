let session = null;
const listeners = new Set();

export const authSession = {
  get: () => session,
  set: (value) => {
    session = value;
    listeners.forEach((listener) => listener());
  },
  clear: () => authSession.set(null),
  subscribe: (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

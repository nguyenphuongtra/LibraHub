import test from 'node:test';
import assert from 'node:assert/strict';

function createStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, String(value)); },
    removeItem: (key) => { values.delete(key); },
    values,
  };
}

const fakeStorage = createStorage();
globalThis.window = { sessionStorage: fakeStorage };
const sessionPath = '../src/lib/authSession.js';
const { authSession } = await import(sessionPath);

const sample = {
  userId: '1234',
  email: 'admin@example.com',
  fullName: 'Admin',
  role: 'Admin',
  accessToken: 'test.access.token',
  refreshToken: 'test.refresh.token',
  accessTokenExpiresAt: '2030-01-01T00:00:00Z',
};

test('login persists session and logout clears it', () => {
  authSession.set(sample);
  assert.deepEqual(authSession.get(), sample);
  assert.ok(fakeStorage.values.size);
  authSession.clear();
  assert.equal(authSession.get(), null);
  assert.equal(fakeStorage.values.size, 0);
});

test('module reload restores the saved session', async () => {
  authSession.set(sample);
  const fresh = await import(`${sessionPath}?reload=1`);
  assert.deepEqual(fresh.authSession.get(), sample);
  authSession.clear();
});

test('malformed stored data is discarded instead of crashing startup', async () => {
  fakeStorage.setItem('librahub.auth.session.v1', '{bad-json');
  const fresh = await import(`${sessionPath}?reload=2`);
  assert.equal(fresh.authSession.get(), null);
  assert.equal(fakeStorage.values.size, 0);
});

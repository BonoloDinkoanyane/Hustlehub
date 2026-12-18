import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api, setToken, setUnauthorizedHandler } from '../src/api';

// a fake fetch that returns a chosen status and JSON body
function mockFetch(status, body) {
  const fn = vi.fn().mockResolvedValue({ 
    ok: status >= 200 
    && status < 300, 
    status, json: async () => body 
  });
  vi.stubGlobal('fetch', fn);
  return fn;
}

beforeEach(() => {
  setToken(null);
  setUnauthorizedHandler(null);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('api client', () => {
  it('sends the bearer token once one is set', async () => {
    const fetchMock = mockFetch(200, { success: true });
    setToken('abc123');
    await api('/gigs');
    expect(fetchMock.mock.calls[0][0]).toBe('/api/gigs');
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer abc123');
  });

  it('sends no Authorization header when logged out', async () => {
    const fetchMock = mockFetch(200, { success: true });
    await api('/gigs');
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBeUndefined();
  });

  it('returns the parsed JSON body on success', async () => {
    mockFetch(200, { success: true, gigs: [] });
    await expect(api('/gigs')).resolves.toEqual({ success: true, gigs: [] });
  });

  it('turns validation errors into one readable message', async () => {
    mockFetch(400, { success: false, errors: ['Title is required', 'Price must be a number'] });
    await expect(api('/gigs', { method: 'POST', body: {} })).rejects.toThrow('Title is required. Price must be a number');
  });

  it('shows the server message for a single error', async () => {
    mockFetch(429, { success: false, message: 'Too many failed login attempts. Please try again in 15 minutes.' });
    await expect(api('/auth/login', { method: 'POST', body: {} })).rejects.toThrow('Too many failed login attempts');
  });

  it('uses a generic message when the response is not JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500, json: async () => { throw new Error('not json'); } }));
    await expect(api('/gigs')).rejects.toThrow('Something went wrong. Please try again.');
  });

  it('reports a friendly message when the server cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(api('/gigs')).rejects.toThrow('Cannot reach the server');
  });

  it('signs the user out on a 401 while a token is held', async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);
    setToken('expired');
    mockFetch(401, { success: false, message: 'Invalid or expired token' });
    await expect(api('/auth/me')).rejects.toThrow();
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('does not sign out on a 401 from a failed login (no token yet)', async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);
    mockFetch(401, { success: false, message: 'Invalid email or password.' });
    await expect(api('/auth/login', { method: 'POST', body: {} })).rejects.toThrow('Invalid email or password.');
    expect(onUnauthorized).not.toHaveBeenCalled();
  });
});
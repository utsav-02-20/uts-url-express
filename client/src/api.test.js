import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  apiFetch,
  createShortUrl,
  deleteShortUrl,
  getAccessToken,
  loginUser,
  logoutUser,
  refreshOnce,
  setAccessToken,
  setUnauthorizedHandler,
} from './api.js';

function jsonResponse(body, status = 200) {
  return new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: body === null ? {} : { 'Content-Type': 'application/json' },
  });
}

describe('client api.js', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    setAccessToken(null);
    setUnauthorizedHandler(null);
    vi.restoreAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('stores access token only in memory and sends Bearer header', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(jsonResponse({ user: { id: 1, email: 'a@b.com' }, accessToken: 'tok-1' }))
      .mockResolvedValueOnce(jsonResponse({ items: [], page: 1, pageSize: 20, total: 0 }));
    globalThis.fetch = fetchMock;

    await loginUser('a@b.com', 'password123');
    expect(getAccessToken()).toBe('tok-1');
    expect(globalThis.localStorage).toBeUndefined();

    await apiFetch('/api/urls?page=1');
    const [, options] = fetchMock.mock.calls[1];
    expect(options.headers.get('Authorization')).toBe('Bearer tok-1');
    expect(options.credentials).toBe('same-origin');
  });

  it('coalesces parallel refreshOnce calls into a single /auth/refresh request', async () => {
    let resolveRefresh;
    const fetchMock = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveRefresh = () => resolve(jsonResponse({ accessToken: 'fresh-token' }));
        }),
    );
    globalThis.fetch = fetchMock;

    const p1 = refreshOnce();
    const p2 = refreshOnce();
    const p3 = refreshOnce();

    resolveRefresh();
    const results = await Promise.all([p1, p2, p3]);

    expect(results).toEqual(['fresh-token', 'fresh-token', 'fresh-token']);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(getAccessToken()).toBe('fresh-token');
  });

  it('on parallel 401 responses, refreshes once and retries both requests with the new token', async () => {
    setAccessToken('expired-token');

    let refreshCount = 0;
    let resolveRefresh;
    const fetchMock = vi.fn((path, options) => {
      if (path === '/auth/refresh') {
        refreshCount++;
        return new Promise((resolve) => {
          resolveRefresh = () => resolve(jsonResponse({ accessToken: 'new-token' }));
        });
      }

      const auth = options.headers.get('Authorization');
      if (auth === 'Bearer expired-token') {
        return Promise.resolve(jsonResponse({ error: { code: 'UNAUTHORIZED', message: 'Expired' } }, 401));
      }
      if (auth === 'Bearer new-token') {
        return Promise.resolve(jsonResponse({ path }));
      }
      return Promise.resolve(jsonResponse({ error: { code: 'UNAUTHORIZED' } }, 401));
    });
    globalThis.fetch = fetchMock;

    const req1 = apiFetch('/api/urls?page=1');
    const req2 = apiFetch('/api/urls?page=2');

    // Let both initial 401s resolve before completing refresh
    await new Promise((r) => setTimeout(r, 10));
    expect(refreshCount).toBe(1);
    resolveRefresh();

    const [res1, res2] = await Promise.all([req1, req2]);
    expect(res1).toEqual({ path: '/api/urls?page=1' });
    expect(res2).toEqual({ path: '/api/urls?page=2' });
    expect(refreshCount).toBe(1);
  });

  it('clears token and triggers unauthorized handler when refresh fails after 401', async () => {
    setAccessToken('expired-token');
    const onUnauth = vi.fn();
    setUnauthorizedHandler(onUnauth);

    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce(jsonResponse({ error: { code: 'UNAUTHORIZED' } }, 401))
      .mockResolvedValueOnce(jsonResponse({ error: { code: 'TOKEN_REUSED', message: 'Reused' } }, 401));

    await expect(apiFetch('/api/urls')).rejects.toBeInstanceOf(ApiError);
    expect(getAccessToken()).toBeNull();
    expect(onUnauth).toHaveBeenCalledTimes(1);
  });

  it('does not attempt refresh on /auth/* 401 errors', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      jsonResponse({ error: { code: 'INVALID_CREDENTIALS', message: 'Wrong password' } }, 401),
    );
    globalThis.fetch = fetchMock;

    await expect(loginUser('a@b.com', 'wrong')).rejects.toMatchObject({
      status: 401,
      code: 'INVALID_CREDENTIALS',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('converts expiresAt to ISO string on create and handles 204 on delete and logout', async () => {
    setAccessToken('tok');
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(jsonResponse({ id: 1, code: 'AbC1234', shortUrl: 'http://localhost:3000/AbC1234' }, 201))
      .mockResolvedValueOnce(jsonResponse(null, 204))
      .mockResolvedValueOnce(jsonResponse(null, 204));
    globalThis.fetch = fetchMock;

    await createShortUrl('https://example.com', '2030-01-01T12:00');
    const createBody = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(createBody.longUrl).toBe('https://example.com');
    expect(createBody.expiresAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);

    const delRes = await deleteShortUrl(1);
    expect(delRes).toBeNull();

    await logoutUser();
    expect(getAccessToken()).toBeNull();
  });
});

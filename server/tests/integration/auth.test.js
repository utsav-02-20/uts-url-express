import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/config/redis.js', () => ({
  redis: {
    multi: vi.fn(() => {
      const chain = {
        incr: () => chain,
        expire: () => chain,
        exec: async () => [[null, 1], [null, 1]],
      };
      return chain;
    }),
  },
}));

const usersByEmail = new Map();
const tokensByHash = new Map();
const urlsByCode = new Map();
let nextUserId = 1;
let nextTokenId = 1;
let nextUrlId = 1;

vi.mock('../../src/repositories/user.repo.js', () => ({
  create: vi.fn(async ({ email, passwordHash }) => {
    if (usersByEmail.has(email)) {
      throw Object.assign(new Error('Duplicate'), { code: 'ER_DUP_ENTRY' });
    }
    const user = { id: nextUserId++, email, password_hash: passwordHash, created_at: new Date() };
    usersByEmail.set(email, user);
    return { id: user.id, email: user.email };
  }),
  findByEmail: vi.fn(async (email) => usersByEmail.get(email) ?? null),
  findById: vi.fn(async (id) => {
    for (const user of usersByEmail.values()) {
      if (user.id === id) return { id: user.id, email: user.email, created_at: user.created_at };
    }
    return null;
  }),
}));

vi.mock('../../src/repositories/token.repo.js', () => ({
  insert: vi.fn(async ({ userId, tokenHash, expiresAt }) => {
    const row = { id: nextTokenId++, user_id: userId, token_hash: tokenHash, expires_at: expiresAt, revoked_at: null };
    tokensByHash.set(tokenHash, row);
    return row;
  }),
  revokeIfActive: vi.fn(async (tokenHash) => {
    const row = tokensByHash.get(tokenHash);
    if (!row || row.revoked_at !== null) return false;
    row.revoked_at = new Date();
    return true;
  }),
  revokeAll: vi.fn(async (userId) => {
    let count = 0;
    for (const row of tokensByHash.values()) {
      if (row.user_id === userId && row.revoked_at === null) {
        row.revoked_at = new Date();
        count++;
      }
    }
    return count;
  }),
}));

vi.mock('../../src/repositories/url.repo.js', () => ({
  insert: vi.fn(async ({ userId, code, longUrl, expiresAt }) => {
    const row = { id: nextUrlId++, user_id: userId, code, long_url: longUrl, clicks: 0, expires_at: expiresAt, created_at: new Date() };
    urlsByCode.set(code, row);
    return { id: row.id, userId, code, longUrl, expiresAt };
  }),
  findByCode: vi.fn(async (code) => urlsByCode.get(code) ?? null),
  findByIdAndUser: vi.fn(async ({ id, userId }) => {
    for (const row of urlsByCode.values()) {
      if (row.id === id && row.user_id === userId) return row;
    }
    return null;
  }),
  findByUser: vi.fn(async ({ userId }) => Array.from(urlsByCode.values()).filter((r) => r.user_id === userId)),
  countByUser: vi.fn(async (userId) => Array.from(urlsByCode.values()).filter((r) => r.user_id === userId).length),
  deleteByIdAndUser: vi.fn(async ({ id, userId }) => {
    for (const [code, row] of urlsByCode.entries()) {
      if (row.id === id && row.user_id === userId) {
        urlsByCode.delete(code);
        return true;
      }
    }
    return false;
  }),
}));

import app from '../../src/app.js';

function getRefreshCookieHeader(res) {
  const cookies = res.headers['set-cookie'] ?? [];
  return cookies.find((c) => c.startsWith('refreshToken='));
}

function cookiePair(setCookieHeader) {
  return setCookieHeader.split(';')[0];
}

describe('Phase 2 Auth HTTP Flow', () => {
  beforeEach(() => {
    usersByEmail.clear();
    tokensByHash.clear();
    urlsByCode.clear();
    nextUserId = 1;
    nextTokenId = 1;
    nextUrlId = 1;
    vi.clearAllMocks();
  });

  it('registers, logs in with strict cookie, rotates refresh tokens, and detects reuse', async () => {
    const regRes = await request(app)
      .post('/auth/register')
      .send({ email: 'alice@example.com', password: 'password123' });
    expect(regRes.status).toBe(201);
    expect(regRes.body).toEqual({ id: 1, email: 'alice@example.com' });

    const dupRes = await request(app)
      .post('/auth/register')
      .send({ email: 'alice@example.com', password: 'password123' });
    expect(dupRes.status).toBe(409);

    const loginRes = await request(app)
      .post('/auth/login')
      .send({ email: 'alice@example.com', password: 'password123' });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.accessToken).toBeTruthy();

    const firstCookie = getRefreshCookieHeader(loginRes);
    expect(firstCookie).toBeTruthy();
    expect(firstCookie).toMatch(/HttpOnly/i);
    expect(firstCookie).toMatch(/SameSite=Strict/i);
    expect(firstCookie).toMatch(/Path=\/auth/i);

    const refreshRes = await request(app)
      .post('/auth/refresh')
      .set('Cookie', cookiePair(firstCookie));
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.accessToken).toBeTruthy();
    const secondCookie = getRefreshCookieHeader(refreshRes);
    expect(secondCookie).toBeTruthy();
    expect(cookiePair(secondCookie)).not.toBe(cookiePair(firstCookie));

    // Reuse of the old rotated token must fail and revoke all active sessions
    const reuseRes = await request(app)
      .post('/auth/refresh')
      .set('Cookie', cookiePair(firstCookie));
    expect(reuseRes.status).toBe(401);
    expect(reuseRes.body).toMatchObject({ error: { code: 'TOKEN_REUSED' } });

    // Even the newer rotated token is now revoked because reuse triggered revokeAll
    const afterReuseRes = await request(app)
      .post('/auth/refresh')
      .set('Cookie', cookiePair(secondCookie));
    expect(afterReuseRes.status).toBe(401);
  });

  it('logout blocks further refresh', async () => {
    await request(app)
      .post('/auth/register')
      .send({ email: 'bob@example.com', password: 'password123' });

    const loginRes = await request(app)
      .post('/auth/login')
      .send({ email: 'bob@example.com', password: 'password123' });
    const cookie = cookiePair(getRefreshCookieHeader(loginRes));

    const logoutRes = await request(app)
      .post('/auth/logout')
      .set('Cookie', cookie);
    expect(logoutRes.status).toBe(204);

    const refreshRes = await request(app)
      .post('/auth/refresh')
      .set('Cookie', cookie);
    expect(refreshRes.status).toBe(401);
  });

  it('user A gets 404 deleting user B link', async () => {
    await request(app).post('/auth/register').send({ email: 'a@example.com', password: 'password123' });
    await request(app).post('/auth/register').send({ email: 'b@example.com', password: 'password123' });

    const loginA = await request(app).post('/auth/login').send({ email: 'a@example.com', password: 'password123' });
    const loginB = await request(app).post('/auth/login').send({ email: 'b@example.com', password: 'password123' });

    const linkB = await request(app)
      .post('/api/urls')
      .set('Authorization', `Bearer ${loginB.body.accessToken}`)
      .send({ longUrl: 'https://example.com/b-only' });
    expect(linkB.status).toBe(201);

    const delAttempt = await request(app)
      .delete(`/api/urls/${linkB.body.id}`)
      .set('Authorization', `Bearer ${loginA.body.accessToken}`);
    expect(delAttempt.status).toBe(404);
  });
});

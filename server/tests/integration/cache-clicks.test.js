import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { state, redisMock, urlRepoMock } = vi.hoisted(() => {
  const state = {
    kv: new Map(),
    hashes: new Map(),
    urls: new Map(),
    nextId: 1,
    redisDown: false,
  };

  function getHash(key) {
    if (!state.hashes.has(key)) state.hashes.set(key, new Map());
    return state.hashes.get(key);
  }

  const redisMock = {
    multi: vi.fn(() => {
      const chain = {
        incr: () => chain,
        expire: () => chain,
        exec: async () => {
          if (state.redisDown) throw new Error('Redis down');
          return [[null, 1], [null, 1]];
        },
      };
      return chain;
    }),
    get: vi.fn(async (key) => {
      if (state.redisDown) throw new Error('Redis down');
      return state.kv.get(key) ?? null;
    }),
    set: vi.fn(async (key, val, ...args) => {
      if (state.redisDown) throw new Error('Redis down');
      if (args.includes('NX') && state.kv.has(key)) return null;
      state.kv.set(key, val);
      return 'OK';
    }),
    del: vi.fn(async (key) => {
      if (state.redisDown) throw new Error('Redis down');
      const deletedKv = state.kv.delete(key);
      const deletedHash = state.hashes.delete(key);
      return deletedKv || deletedHash ? 1 : 0;
    }),
    exists: vi.fn(async (key) => (state.kv.has(key) || state.hashes.has(key) ? 1 : 0)),
    rename: vi.fn(async (from, to) => {
      if (!state.hashes.has(from)) throw new Error('ERR no such key');
      state.hashes.set(to, state.hashes.get(from));
      state.hashes.delete(from);
      return 'OK';
    }),
    hincrby: vi.fn(async (key, field, delta) => {
      if (state.redisDown) throw new Error('Redis down');
      const h = getHash(key);
      const next = (h.get(field) ?? 0) + delta;
      h.set(field, next);
      return next;
    }),
    hgetall: vi.fn(async (key) => {
      const h = state.hashes.get(key);
      if (!h) return {};
      const out = {};
      for (const [k, v] of h.entries()) out[k] = String(v);
      return out;
    }),
    eval: vi.fn(async (_script, _numKeys, key, token) => {
      if (state.kv.get(key) === token) {
        state.kv.delete(key);
        return 1;
      }
      return 0;
    }),
  };

  const urlRepoMock = {
    insert: vi.fn(async ({ userId, code, longUrl, expiresAt }) => {
      const row = {
        id: state.nextId++,
        user_id: userId,
        code,
        long_url: longUrl,
        clicks: 0,
        expires_at: expiresAt,
        created_at: new Date(),
      };
      state.urls.set(code, row);
      return { id: row.id, userId, code, longUrl, expiresAt };
    }),
    findByCode: vi.fn(async (code) => state.urls.get(code) ?? null),
    findByIdAndUser: vi.fn(async ({ id, userId }) => {
      for (const row of state.urls.values()) {
        if (row.id === id && row.user_id === userId) return row;
      }
      return null;
    }),
    findByUser: vi.fn(async ({ userId }) =>
      Array.from(state.urls.values()).filter((r) => r.user_id === userId),
    ),
    countByUser: vi.fn(async (userId) =>
      Array.from(state.urls.values()).filter((r) => r.user_id === userId).length,
    ),
    deleteByIdAndUser: vi.fn(async ({ id, userId }) => {
      for (const [code, row] of state.urls.entries()) {
        if (row.id === id && row.user_id === userId) {
          state.urls.delete(code);
          return true;
        }
      }
      return false;
    }),
    incrementClicksBatch: vi.fn(async (entries) => {
      for (const [code, count] of entries) {
        const row = state.urls.get(code);
        if (row) row.clicks += count;
      }
    }),
  };

  return { state, redisMock, urlRepoMock };
});

vi.mock('../../src/config/redis.js', () => ({ redis: redisMock }));
vi.mock('../../src/repositories/url.repo.js', () => urlRepoMock);

import app from '../../src/app.js';
import { env } from '../../src/config/env.js';
import { flushClicks } from '../../src/services/click.service.js';

function makeAccessToken(userId) {
  return jwt.sign({ sub: String(userId) }, env.ACCESS_SECRET, { expiresIn: '15m' });
}

describe('Phase 4 caching and click counting', () => {
  const token = makeAccessToken(1);

  beforeEach(() => {
    state.kv.clear();
    state.hashes.clear();
    state.urls.clear();
    state.nextId = 1;
    state.redisDown = false;
    vi.clearAllMocks();
  });

  it('caches redirect on first hit, skips MySQL on second hit, and flushes clicks', async () => {
    const createRes = await request(app)
      .post('/api/urls')
      .set('Authorization', `Bearer ${token}`)
      .send({ longUrl: 'https://example.com/popular' });
    expect(createRes.status).toBe(201);
    const { code } = createRes.body;

    // First visit: cache miss -> hits MySQL, writes cache, records click
    const first = await request(app).get(`/${code}`).redirects(0);
    expect(first.status).toBe(302);
    expect(first.headers.location).toBe('https://example.com/popular');
    expect(urlRepoMock.findByCode).toHaveBeenCalledTimes(1);

    // Second visit: cache hit -> skips MySQL, records click
    const second = await request(app).get(`/${code}`).redirects(0);
    expect(second.status).toBe(302);
    expect(second.headers.location).toBe('https://example.com/popular');
    expect(urlRepoMock.findByCode).toHaveBeenCalledTimes(1);

    // Flush clicks into MySQL
    const flushed = await flushClicks();
    expect(flushed).toEqual({ flushed: 2, skipped: false });

    const listRes = await request(app)
      .get('/api/urls')
      .set('Authorization', `Bearer ${token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.items[0].clicks).toBe(2);
  });

  it('clears cache on delete so subsequent redirects return 404', async () => {
    const createRes = await request(app)
      .post('/api/urls')
      .set('Authorization', `Bearer ${token}`)
      .send({ longUrl: 'https://example.com/bye' });
    const { id, code } = createRes.body;

    await request(app).get(`/${code}`).redirects(0);
    expect(state.kv.has(`url:${code}`)).toBe(true);

    const delRes = await request(app)
      .delete(`/api/urls/${id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delRes.status).toBe(204);
    expect(state.kv.has(`url:${code}`)).toBe(false);

    const afterDel = await request(app).get(`/${code}`);
    expect(afterDel.status).toBe(404);
  });

  it('redirects still work when Redis is stopped', async () => {
    const createRes = await request(app)
      .post('/api/urls')
      .set('Authorization', `Bearer ${token}`)
      .send({ longUrl: 'https://example.com/resilient' });
    const { code } = createRes.body;

    state.redisDown = true;

    const redirectRes = await request(app).get(`/${code}`).redirects(0);
    expect(redirectRes.status).toBe(302);
    expect(redirectRes.headers.location).toBe('https://example.com/resilient');
  });
});

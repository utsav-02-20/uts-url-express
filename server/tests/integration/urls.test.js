import jwt from 'jsonwebtoken';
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
    get: vi.fn(async () => null),
    set: vi.fn(async () => 'OK'),
    del: vi.fn(async () => 1),
    hincrby: vi.fn(async () => 1),
  },
}));

const store = new Map();
let nextId = 1;

vi.mock('../../src/repositories/url.repo.js', () => ({
  insert: vi.fn(async ({ userId, code, longUrl, linkType = 'url', expiresAt }) => {
    if (store.has(code)) {
      throw Object.assign(new Error('Duplicate entry'), { code: 'ER_DUP_ENTRY' });
    }
    const id = nextId++;
    store.set(code, {
      id,
      user_id: userId,
      code,
      long_url: longUrl,
      link_type: linkType,
      clicks: 0,
      expires_at: expiresAt,
      created_at: new Date(),
    });
    return { id, userId, code, longUrl, linkType, expiresAt };
  }),
  findByCode: vi.fn(async (code) => store.get(code) ?? null),
  findByIdAndUser: vi.fn(async ({ id, userId }) => {
    for (const row of store.values()) {
      if (row.id === id && row.user_id === userId) return row;
    }
    return null;
  }),
  findByUser: vi.fn(async ({ userId, limit, offset }) =>
    Array.from(store.values())
      .filter((row) => row.user_id === userId)
      .slice(offset, offset + limit),
  ),
  countByUser: vi.fn(
    async (userId) => Array.from(store.values()).filter((row) => row.user_id === userId).length,
  ),
  deleteByIdAndUser: vi.fn(async ({ id, userId }) => {
    for (const [code, row] of store.entries()) {
      if (row.id === id && row.user_id === userId) {
        store.delete(code);
        return true;
      }
    }
    return false;
  }),
}));

import app from '../../src/app.js';
import { env } from '../../src/config/env.js';
import * as urlRepo from '../../src/repositories/url.repo.js';

function makeAccessToken(userId) {
  return jwt.sign({ sub: String(userId) }, env.ACCESS_SECRET, { expiresIn: '15m' });
}

describe('HTTP URL API', () => {
  const userAToken = makeAccessToken(1);
  const userBToken = makeAccessToken(2);

  beforeEach(() => {
    store.clear();
    nextId = 1;
    vi.clearAllMocks();
  });

  it('GET /health returns 200 ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('POST /api/urls requires Bearer token', async () => {
    const res = await request(app)
      .post('/api/urls')
      .send({ longUrl: 'https://example.com/hello' });

    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ error: { code: 'UNAUTHORIZED' } });
  });

  it('POST /api/urls creates a short link and GET /:code redirects with 302', async () => {
    const createRes = await request(app)
      .post('/api/urls')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ longUrl: 'https://example.com/hello' });

    expect(createRes.status).toBe(201);
    expect(createRes.body.id).toBe(1);
    expect(createRes.body.code).toMatch(/^[0-9A-Za-z]{7}$/);
    expect(createRes.body.shortUrl).toBe(`http://localhost:3000/${createRes.body.code}`);
    expect(createRes.body.longUrl).toBe('https://example.com/hello');
    expect(createRes.body.linkType).toBe('url');

    const redirectRes = await request(app).get(`/${createRes.body.code}`).redirects(0);
    expect(redirectRes.status).toBe(302);
    expect(redirectRes.headers.location).toBe('https://example.com/hello');
  });

  it('detects and returns pdf linkType on create and list', async () => {
    const createRes = await request(app)
      .post('/api/urls')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ longUrl: 'https://example.com/docs/guide.pdf' });

    expect(createRes.status).toBe(201);
    expect(createRes.body.linkType).toBe('pdf');

    const listRes = await request(app)
      .get('/api/urls?page=1')
      .set('Authorization', `Bearer ${userAToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.items[0].linkType).toBe('pdf');
  });

  it('GET /api/urls lists only the current user links', async () => {
    await request(app)
      .post('/api/urls')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ longUrl: 'https://example.com/a' });

    await request(app)
      .post('/api/urls')
      .set('Authorization', `Bearer ${userBToken}`)
      .send({ longUrl: 'https://example.com/b' });

    const listRes = await request(app)
      .get('/api/urls?page=1')
      .set('Authorization', `Bearer ${userAToken}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.total).toBe(1);
    expect(listRes.body.items).toHaveLength(1);
    expect(listRes.body.items[0].longUrl).toBe('https://example.com/a');
  });

  it('DELETE /api/urls/:id returns 404 for another user and 204 for owner', async () => {
    const createRes = await request(app)
      .post('/api/urls')
      .set('Authorization', `Bearer ${userBToken}`)
      .send({ longUrl: 'https://example.com/private' });

    const crossDelete = await request(app)
      .delete(`/api/urls/${createRes.body.id}`)
      .set('Authorization', `Bearer ${userAToken}`);
    expect(crossDelete.status).toBe(404);

    const ownerDelete = await request(app)
      .delete(`/api/urls/${createRes.body.id}`)
      .set('Authorization', `Bearer ${userBToken}`);
    expect(ownerDelete.status).toBe(204);
  });

  it('GET /:code returns 404 for unknown code', async () => {
    const res = await request(app).get('/noSuch1');
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ error: { code: 'NOT_FOUND' } });
  });

  it('GET /:code returns 410 for expired link', async () => {
    const past = new Date(Date.now() - 60_000).toISOString();
    const createRes = await request(app)
      .post('/api/urls')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ longUrl: 'https://example.com/expired', expiresAt: past });

    expect(createRes.status).toBe(201);

    const redirectRes = await request(app).get(`/${createRes.body.code}`);
    expect(redirectRes.status).toBe(410);
    expect(redirectRes.body).toMatchObject({ error: { code: 'EXPIRED' } });
  });

  it('POST /api/urls returns 400 when longUrl is missing', async () => {
    const res = await request(app)
      .post('/api/urls')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({});
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
  });

  it('returns 400 INVALID_JSON on malformed JSON body', async () => {
    const res = await request(app)
      .post('/api/urls')
      .set('Authorization', `Bearer ${userAToken}`)
      .set('Content-Type', 'application/json')
      .send('{bad-json');

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: { code: 'INVALID_JSON' } });
  });

  it('returns 404 JSON for unknown API routes', async () => {
    const res = await request(app).get('/api/unknown');
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ error: { code: 'NOT_FOUND' } });
  });

  it('returns 500 INTERNAL_ERROR without leaking details on unexpected DB failure', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    urlRepo.findByCode.mockRejectedValueOnce(new Error('secret db password leak'));

    const res = await request(app).get('/abc1234');
    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred',
      },
    });
    expect(errorSpy).toHaveBeenCalledTimes(1);
    errorSpy.mockRestore();
  });
});

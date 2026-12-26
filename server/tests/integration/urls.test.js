import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const store = new Map();
let nextId = 1;

vi.mock('../../src/repositories/url.repo.js', () => ({
  insert: vi.fn(async ({ userId, code, longUrl, expiresAt }) => {
    if (store.has(code)) {
      throw Object.assign(new Error('Duplicate entry'), { code: 'ER_DUP_ENTRY' });
    }
    const id = nextId++;
    store.set(code, {
      id,
      user_id: userId,
      code,
      long_url: longUrl,
      clicks: 0,
      expires_at: expiresAt,
      created_at: new Date(),
    });
    return { id, userId, code, longUrl, expiresAt };
  }),
  findByCode: vi.fn(async (code) => store.get(code) ?? null),
}));

import app from '../../src/app.js';
import * as urlRepo from '../../src/repositories/url.repo.js';

describe('Phase 1 HTTP API', () => {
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

  it('POST /api/urls creates a short link and GET /:code redirects with 302', async () => {
    const createRes = await request(app)
      .post('/api/urls')
      .send({ longUrl: 'https://example.com/hello' });

    expect(createRes.status).toBe(201);
    expect(createRes.body.id).toBe(1);
    expect(createRes.body.code).toMatch(/^[0-9A-Za-z]{7}$/);
    expect(createRes.body.shortUrl).toBe(`http://localhost:3000/${createRes.body.code}`);
    expect(createRes.body.longUrl).toBe('https://example.com/hello');

    const redirectRes = await request(app)
      .get(`/${createRes.body.code}`)
      .redirects(0);

    expect(redirectRes.status).toBe(302);
    expect(redirectRes.headers.location).toBe('https://example.com/hello');
  });

  it('GET /:code returns 404 for unknown code', async () => {
    const res = await request(app).get('/noSuch1');
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({
      error: {
        code: 'NOT_FOUND',
      },
    });
  });

  it('GET /:code returns 410 for expired link', async () => {
    const past = new Date(Date.now() - 60_000).toISOString();
    const createRes = await request(app)
      .post('/api/urls')
      .send({ longUrl: 'https://example.com/expired', expiresAt: past });

    expect(createRes.status).toBe(201);

    const redirectRes = await request(app).get(`/${createRes.body.code}`);
    expect(redirectRes.status).toBe(410);
    expect(redirectRes.body).toMatchObject({
      error: {
        code: 'EXPIRED',
      },
    });
  });

  it('POST /api/urls returns 400 when longUrl is missing', async () => {
    const res = await request(app).post('/api/urls').send({});
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      error: {
        code: 'VALIDATION_ERROR',
      },
    });
  });

  it('returns 400 INVALID_JSON on malformed JSON body', async () => {
    const res = await request(app)
      .post('/api/urls')
      .set('Content-Type', 'application/json')
      .send('{bad-json');

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      error: {
        code: 'INVALID_JSON',
      },
    });
  });

  it('returns 404 JSON for unknown API routes', async () => {
    const res = await request(app).get('/api/unknown');
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({
      error: {
        code: 'NOT_FOUND',
      },
    });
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

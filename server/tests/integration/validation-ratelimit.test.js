import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const counters = new Map();
let failRedis = false;

vi.mock('../../src/config/redis.js', () => ({
  redis: {
    multi: vi.fn(() => {
      let targetKey;
      const chain = {
        incr(key) {
          targetKey = key;
          return chain;
        },
        expire() {
          return chain;
        },
        async exec() {
          if (failRedis) throw new Error('Redis unavailable');
          const next = (counters.get(targetKey) ?? 0) + 1;
          counters.set(targetKey, next);
          return [[null, next], [null, 1]];
        },
      };
      return chain;
    }),
  },
}));

vi.mock('../../src/repositories/user.repo.js', () => ({
  create: vi.fn(),
  findByEmail: vi.fn(async () => null),
  findById: vi.fn(async () => null),
}));

vi.mock('../../src/repositories/url.repo.js', () => ({
  insert: vi.fn(async ({ userId, code, longUrl, expiresAt }) => ({
    id: 1,
    userId,
    code,
    longUrl,
    expiresAt,
  })),
  findByCode: vi.fn(async () => null),
  findByIdAndUser: vi.fn(async () => null),
  findByUser: vi.fn(async () => []),
  countByUser: vi.fn(async () => 0),
  deleteByIdAndUser: vi.fn(async () => false),
}));

import app from '../../src/app.js';
import { env } from '../../src/config/env.js';

function makeAccessToken(userId) {
  return jwt.sign({ sub: String(userId) }, env.ACCESS_SECRET, { expiresIn: '15m' });
}

describe('Phase 3 validation and rate limiting', () => {
  beforeEach(() => {
    counters.clear();
    failRedis = false;
    vi.clearAllMocks();
  });

  it('rejects javascript: URLs and invalid registration email with 400 VALIDATION_ERROR', async () => {
    const token = makeAccessToken(1);
    const badUrl = await request(app)
      .post('/api/urls')
      .set('Authorization', `Bearer ${token}`)
      .send({ longUrl: 'javascript:alert(1)' });

    expect(badUrl.status).toBe(400);
    expect(badUrl.body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });

    const badReg = await request(app)
      .post('/auth/register')
      .send({ email: 'not-an-email', password: 'password123' });

    expect(badReg.status).toBe(400);
    expect(badReg.body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
  });

  it('rate limits login to 10/min per IP (using X-Forwarded-For with trust proxy)', async () => {
    for (let i = 0; i < 10; i++) {
      const res = await request(app)
        .post('/auth/login')
        .set('X-Forwarded-For', '203.0.113.10')
        .send({ email: 'nobody@example.com', password: 'password123' });
      expect(res.status).toBe(401);
    }

    const blocked = await request(app)
      .post('/auth/login')
      .set('X-Forwarded-For', '203.0.113.10')
      .send({ email: 'nobody@example.com', password: 'password123' });

    expect(blocked.status).toBe(429);
    expect(blocked.headers['retry-after']).toBe('60');
    expect(blocked.body).toMatchObject({ error: { code: 'RATE_LIMITED' } });

    // Different forwarded IP has its own bucket
    const otherIp = await request(app)
      .post('/auth/login')
      .set('X-Forwarded-For', '203.0.113.11')
      .send({ email: 'nobody@example.com', password: 'password123' });
    expect(otherIp.status).toBe(401);
  });

  it('rate limits link creation to 30/min per user', async () => {
    const tokenA = makeAccessToken(10);
    const tokenB = makeAccessToken(20);

    for (let i = 0; i < 30; i++) {
      const res = await request(app)
        .post('/api/urls')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ longUrl: 'https://example.com' });
      expect(res.status).toBe(201);
    }

    const blocked = await request(app)
      .post('/api/urls')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ longUrl: 'https://example.com' });
    expect(blocked.status).toBe(429);
    expect(blocked.body).toMatchObject({ error: { code: 'RATE_LIMITED' } });

    const otherUser = await request(app)
      .post('/api/urls')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ longUrl: 'https://example.com' });
    expect(otherUser.status).toBe(201);
  });

  it('allows requests when Redis is down (fail-open)', async () => {
    failRedis = true;
    const token = makeAccessToken(1);

    const res = await request(app)
      .post('/api/urls')
      .set('Authorization', `Bearer ${token}`)
      .send({ longUrl: 'https://example.com/ok' });
    expect(res.status).toBe(201);
  });
});

import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { MySqlContainer } from '@testcontainers/mysql';
import { RedisContainer } from '@testcontainers/redis';
import mysql from 'mysql2/promise';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

function getRefreshCookieHeader(res) {
  const cookies = res.headers['set-cookie'] ?? [];
  return cookies.find((c) => c.startsWith('refreshToken='));
}

function cookiePair(setCookieHeader) {
  return setCookieHeader.split(';')[0];
}

async function waitForRedisReady(client) {
  if (client.status === 'ready') return;
  await once(client, 'ready');
}

describe('Integration (MySQL 8 + Redis 7 Testcontainers)', () => {
  let mysqlContainer;
  let redisContainer;
  let app;
  let pool;
  let redis;
  let flushClicks;
  let stopClickFlush;

  beforeAll(async () => {
    [mysqlContainer, redisContainer] = await Promise.all([
      new MySqlContainer('mysql:8.0')
        .withDatabase('shortener')
        .withUsername('app')
        .withUserPassword('app-pass')
        .withRootPassword('root-pass')
        .start(),
      new RedisContainer('redis:7-alpine').start(),
    ]);

    process.env.NODE_ENV = 'test';
    process.env.BASE_URL = 'http://localhost:3000';
    process.env.DB_HOST = mysqlContainer.getHost();
    process.env.DB_PORT = String(mysqlContainer.getPort());
    process.env.DB_USER = mysqlContainer.getUsername();
    process.env.DB_PASSWORD = mysqlContainer.getUserPassword();
    process.env.DB_NAME = mysqlContainer.getDatabase();
    process.env.REDIS_URL = redisContainer.getConnectionUrl();
    process.env.ACCESS_SECRET = 'test-access-secret-long-enough';
    process.env.REFRESH_SECRET = 'test-refresh-secret-different-value';

    // Load schema.sql before importing app.js
    const schemaPath = path.resolve(import.meta.dirname, '../../db/schema.sql');
    const schemaSql = await readFile(schemaPath, 'utf8');
    const setupConn = await mysql.createConnection({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      multipleStatements: true,
      timezone: 'Z',
      allowPublicKeyRetrieval: true,
    });
    try {
      await setupConn.query(schemaSql);
    } finally {
      await setupConn.end();
    }

    // Import app and infrastructure only after env vars and schema are ready
    ({ default: app } = await import('../../src/app.js'));
    ({ pool } = await import('../../src/config/db.js'));
    ({ redis } = await import('../../src/config/redis.js'));
    ({ flushClicks, stopClickFlush } = await import('../../src/services/click.service.js'));

    await waitForRedisReady(redis);
  });

  beforeEach(async () => {
    await pool.execute('DELETE FROM refresh_tokens');
    await pool.execute('DELETE FROM urls');
    await pool.execute('DELETE FROM users');
    await redis.flushall();
  });

  afterAll(async () => {
    stopClickFlush?.();
    redis?.disconnect();
    await pool?.end();
    await Promise.all([
      mysqlContainer?.stop(),
      redisContainer?.stop(),
    ]);
  });

  async function registerAndLogin(email, password = 'password123') {
    const regRes = await request(app).post('/auth/register').send({ email, password });
    expect(regRes.status).toBe(201);
    const loginRes = await request(app).post('/auth/login').send({ email, password });
    expect(loginRes.status).toBe(200);
    return {
      user: loginRes.body.user,
      accessToken: loginRes.body.accessToken,
      refreshCookie: cookiePair(getRefreshCookieHeader(loginRes)),
    };
  }

  it('registers, logs in, creates a link, redirects 302, caches, and flushes clicks to MySQL', async () => {
    const { accessToken } = await registerAndLogin('alice@example.com');

    const createRes = await request(app)
      .post('/api/urls')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ longUrl: 'https://example.com/e2e' });

    expect(createRes.status).toBe(201);
    const { code } = createRes.body;

    const first = await request(app).get(`/${code}`).redirects(0);
    expect(first.status).toBe(302);
    expect(first.headers.location).toBe('https://example.com/e2e');
    expect(await redis.get(`url:${code}`)).toBe('https://example.com/e2e');

    const second = await request(app).get(`/${code}`).redirects(0);
    expect(second.status).toBe(302);

    const flushResult = await flushClicks();
    expect(flushResult).toEqual({ flushed: 2, skipped: false });

    const listRes = await request(app)
      .get('/api/urls?page=1')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.items[0].clicks).toBe(2);
  });

  it('returns 410 for an expired link and does not cache it', async () => {
    const { accessToken } = await registerAndLogin('expiry@example.com');
    const past = new Date(Date.now() - 60_000).toISOString();

    const createRes = await request(app)
      .post('/api/urls')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ longUrl: 'https://example.com/old', expiresAt: past });
    expect(createRes.status).toBe(201);

    const res = await request(app).get(`/${createRes.body.code}`);
    expect(res.status).toBe(410);
    expect(res.body).toMatchObject({ error: { code: 'EXPIRED' } });
    expect(await redis.get(`url:${createRes.body.code}`)).toBeNull();
  });

  it('returns 404 when another user tries to delete a link', async () => {
    const userA = await registerAndLogin('owner@example.com');
    const userB = await registerAndLogin('other@example.com');

    const createRes = await request(app)
      .post('/api/urls')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ longUrl: 'https://example.com/private' });

    const crossDelete = await request(app)
      .delete(`/api/urls/${createRes.body.id}`)
      .set('Authorization', `Bearer ${userB.accessToken}`);
    expect(crossDelete.status).toBe(404);
  });

  it('returns 401 TOKEN_REUSED on refresh token reuse and revokes all user tokens', async () => {
    const { refreshCookie: firstCookie } = await registerAndLogin('reuse@example.com');

    const rotatedRes = await request(app)
      .post('/auth/refresh')
      .set('Cookie', firstCookie);
    expect(rotatedRes.status).toBe(200);
    const secondCookie = cookiePair(getRefreshCookieHeader(rotatedRes));

    // Reusing the old cookie must fail and revoke the active rotated token too
    const reuseRes = await request(app)
      .post('/auth/refresh')
      .set('Cookie', firstCookie);
    expect(reuseRes.status).toBe(401);
    expect(reuseRes.body).toMatchObject({ error: { code: 'TOKEN_REUSED' } });

    const secondAfterReuse = await request(app)
      .post('/auth/refresh')
      .set('Cookie', secondCookie);
    expect(secondAfterReuse.status).toBe(401);
  });

  it('rate limits login to 429 on request 11 with real Redis', async () => {
    for (let i = 0; i < 10; i++) {
      const res = await request(app)
        .post('/auth/login')
        .set('X-Forwarded-For', '198.51.100.25')
        .send({ email: 'nobody@example.com', password: 'password123' });
      expect(res.status).toBe(401);
    }

    const blocked = await request(app)
      .post('/auth/login')
      .set('X-Forwarded-For', '198.51.100.25')
      .send({ email: 'nobody@example.com', password: 'password123' });
    expect(blocked.status).toBe(429);
    expect(blocked.headers['retry-after']).toBe('60');
    expect(blocked.body).toMatchObject({ error: { code: 'RATE_LIMITED' } });
  });

  it('clears url:{code} from Redis cache when a link is deleted', async () => {
    const { accessToken } = await registerAndLogin('cache@example.com');

    const createRes = await request(app)
      .post('/api/urls')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ longUrl: 'https://example.com/cached' });
    const { id, code } = createRes.body;

    // Warm the cache
    const warm = await request(app).get(`/${code}`).redirects(0);
    expect(warm.status).toBe(302);
    expect(await redis.get(`url:${code}`)).toBe('https://example.com/cached');

    // Delete removes cache entry and DB row
    const delRes = await request(app)
      .delete(`/api/urls/${id}`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(delRes.status).toBe(204);
    expect(await redis.get(`url:${code}`)).toBeNull();

    const afterDel = await request(app).get(`/${code}`);
    expect(afterDel.status).toBe(404);
  });
});

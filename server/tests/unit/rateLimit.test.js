import { beforeEach, describe, expect, it, vi } from 'vitest';

const { execMock, multiMock } = vi.hoisted(() => {
  const execMock = vi.fn();
  const multiMock = vi.fn(() => {
    const chain = {
      incr: vi.fn(() => chain),
      expire: vi.fn(() => chain),
      exec: execMock,
    };
    return chain;
  });
  return { execMock, multiMock };
});

vi.mock('../../src/config/redis.js', () => ({
  redis: {
    multi: multiMock,
  },
}));

import { rateLimit } from '../../src/middleware/rateLimit.js';

function makeRes() {
  const res = {
    headers: {},
    statusCode: null,
    body: null,
    set(key, val) {
      this.headers[key] = val;
      return this;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

describe('rateLimit middleware', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('allows requests up to max and keys by userId when present', async () => {
    execMock.mockResolvedValueOnce([[null, 1], [null, 1]]);
    const middleware = rateLimit('create_url', 30, 60);
    const req = { userId: 42, ip: '1.2.3.4' };
    const res = makeRes();
    const next = vi.fn();

    await middleware(req, res, next);

    const chain = multiMock.mock.results[0].value;
    expect(chain.incr).toHaveBeenCalledWith('rl:create_url:42');
    expect(chain.expire).toHaveBeenCalledWith('rl:create_url:42', 60, 'NX');
    expect(next).toHaveBeenCalledTimes(1);
    expect(res.statusCode).toBeNull();
  });

  it('returns 429 RATE_LIMITED with Retry-After when limit is exceeded', async () => {
    execMock.mockResolvedValueOnce([[null, 11], [null, 0]]);
    const middleware = rateLimit('login', 10, 60);
    const req = { ip: '10.0.0.1' };
    const res = makeRes();
    const next = vi.fn();

    await middleware(req, res, next);

    const chain = multiMock.mock.results[0].value;
    expect(chain.incr).toHaveBeenCalledWith('rl:login:10.0.0.1');
    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(429);
    expect(res.headers['Retry-After']).toBe('60');
    expect(res.body).toEqual({
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many requests, please try again later',
      },
    });
  });

  it('fails open when Redis throws', async () => {
    execMock.mockRejectedValueOnce(new Error('Redis down'));
    const middleware = rateLimit('login', 10, 60);
    const req = { ip: '10.0.0.1' };
    const res = makeRes();
    const next = vi.fn();

    await middleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.statusCode).toBeNull();
  });
});

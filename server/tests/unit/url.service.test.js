import { beforeEach, describe, expect, it, vi } from 'vitest';

const { redisMock } = vi.hoisted(() => ({
  redisMock: {
    get: vi.fn(),
    set: vi.fn(),
    del: vi.fn(),
    hincrby: vi.fn(),
  },
}));

vi.mock('../../src/config/redis.js', () => ({
  redis: redisMock,
}));

vi.mock('../../src/repositories/url.repo.js', () => ({
  insert: vi.fn(),
  findByCode: vi.fn(),
  findByIdAndUser: vi.fn(),
  findByUser: vi.fn(),
  countByUser: vi.fn(),
  deleteByIdAndUser: vi.fn(),
}));

import * as urlRepo from '../../src/repositories/url.repo.js';
import * as urlService from '../../src/services/url.service.js';
import { AppError } from '../../src/utils/AppError.js';

describe('url.service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    redisMock.get.mockResolvedValue(null);
    redisMock.set.mockResolvedValue('OK');
    redisMock.del.mockResolvedValue(1);
  });

  describe('createUrl', () => {
    it('creates a short URL and returns expected shape', async () => {
      urlRepo.insert.mockResolvedValueOnce({ id: 42 });

      const result = await urlService.createUrl(1, 'https://example.com/docs');

      expect(urlRepo.insert).toHaveBeenCalledTimes(1);
      expect(urlRepo.insert).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 1,
          longUrl: 'https://example.com/docs',
          linkType: 'url',
          expiresAt: null,
        }),
      );
      expect(result.id).toBe(42);
      expect(result.code).toMatch(/^[0-9A-Za-z]{7}$/);
      expect(result.shortUrl).toBe(`http://localhost:3000/${result.code}`);
      expect(result.longUrl).toBe('https://example.com/docs');
      expect(result.linkType).toBe('url');
      expect(result.expiresAt).toBeNull();
    });

    it('detects and returns pdf linkType for PDF URLs', async () => {
      urlRepo.insert.mockResolvedValueOnce({ id: 43 });

      const result = await urlService.createUrl(1, 'https://example.com/manual.pdf?v=2');

      expect(urlRepo.insert).toHaveBeenCalledWith(
        expect.objectContaining({
          linkType: 'pdf',
        }),
      );
      expect(result.linkType).toBe('pdf');
    });

    it('normalizes valid expiresAt ISO string to Date', async () => {
      const iso = '2030-01-01T00:00:00.000Z';
      urlRepo.insert.mockResolvedValueOnce({ id: 7 });

      const result = await urlService.createUrl(1, 'https://example.com', iso);

      expect(urlRepo.insert).toHaveBeenCalledWith(
        expect.objectContaining({
          expiresAt: new Date(iso),
        }),
      );
      expect(result.expiresAt).toBe(iso);
    });

    it('retries up to 3 times on ER_DUP_ENTRY and succeeds', async () => {
      const dupErr = Object.assign(new Error('Duplicate'), { code: 'ER_DUP_ENTRY' });
      urlRepo.insert
        .mockRejectedValueOnce(dupErr)
        .mockRejectedValueOnce(dupErr)
        .mockResolvedValueOnce({ id: 99 });

      const result = await urlService.createUrl(1, 'https://example.com');

      expect(urlRepo.insert).toHaveBeenCalledTimes(3);
      expect(result.id).toBe(99);
    });

    it('throws 503 CODE_GENERATION_FAILED after 3 duplicate collisions', async () => {
      const dupErr = Object.assign(new Error('Duplicate'), { code: 'ER_DUP_ENTRY' });
      urlRepo.insert.mockRejectedValue(dupErr);

      await expect(urlService.createUrl(1, 'https://example.com')).rejects.toMatchObject({
        statusCode: 503,
        code: 'CODE_GENERATION_FAILED',
      });
      expect(urlRepo.insert).toHaveBeenCalledTimes(3);
    });

    it('rethrows non-duplicate DB errors immediately', async () => {
      const dbErr = Object.assign(new Error('Connection lost'), { code: 'PROTOCOL_CONNECTION_LOST' });
      urlRepo.insert.mockRejectedValueOnce(dbErr);

      await expect(urlService.createUrl(1, 'https://example.com')).rejects.toBe(dbErr);
      expect(urlRepo.insert).toHaveBeenCalledTimes(1);
    });

    it('throws 400 VALIDATION_ERROR for missing longUrl', async () => {
      await expect(urlService.createUrl(1, '')).rejects.toMatchObject({
        statusCode: 400,
        code: 'VALIDATION_ERROR',
      });
      expect(urlRepo.insert).not.toHaveBeenCalled();
    });

    it('throws 400 VALIDATION_ERROR for invalid expiresAt', async () => {
      await expect(urlService.createUrl(1, 'https://example.com', 'not-a-date')).rejects.toMatchObject({
        statusCode: 400,
        code: 'VALIDATION_ERROR',
      });
      expect(urlRepo.insert).not.toHaveBeenCalled();
    });
  });

  describe('listUrls', () => {
    it('returns paginated items scoped to the user', async () => {
      const createdAt = new Date('2026-12-26T10:00:00.000Z');
      urlRepo.findByUser.mockResolvedValueOnce([
        {
          id: 1,
          code: 'AbC1234',
          long_url: 'https://example.com',
          link_type: 'url',
          clicks: 3,
          expires_at: null,
          created_at: createdAt,
        },
      ]);
      urlRepo.countByUser.mockResolvedValueOnce(21);

      const res = await urlService.listUrls(9, '2');

      expect(urlRepo.findByUser).toHaveBeenCalledWith({ userId: 9, limit: 20, offset: 20 });
      expect(res).toEqual({
        items: [
          {
            id: 1,
            code: 'AbC1234',
            shortUrl: 'http://localhost:3000/AbC1234',
            longUrl: 'https://example.com',
            linkType: 'url',
            clicks: 3,
            expiresAt: null,
            createdAt: createdAt.toISOString(),
          },
        ],
        page: 2,
        pageSize: 20,
        total: 21,
      });
    });

    it('falls back to page 1 for invalid page query values', async () => {
      urlRepo.findByUser.mockResolvedValueOnce([]);
      urlRepo.countByUser.mockResolvedValueOnce(0);

      const res = await urlService.listUrls(9, '-3');
      expect(urlRepo.findByUser).toHaveBeenCalledWith({ userId: 9, limit: 20, offset: 0 });
      expect(res.page).toBe(1);
    });
  });

  describe('deleteUrl', () => {
    it('deletes a link belonging to the user and invalidates Redis cache', async () => {
      urlRepo.findByIdAndUser.mockResolvedValueOnce({ id: 12, user_id: 9, code: 'AbC1234' });
      urlRepo.deleteByIdAndUser.mockResolvedValueOnce(true);

      await expect(urlService.deleteUrl(9, '12')).resolves.toBeUndefined();
      expect(urlRepo.deleteByIdAndUser).toHaveBeenCalledWith({ id: 12, userId: 9 });
      expect(redisMock.del).toHaveBeenCalledWith('url:AbC1234');
    });

    it('still succeeds when Redis del fails', async () => {
      urlRepo.findByIdAndUser.mockResolvedValueOnce({ id: 12, user_id: 9, code: 'AbC1234' });
      urlRepo.deleteByIdAndUser.mockResolvedValueOnce(true);
      redisMock.del.mockRejectedValueOnce(new Error('Redis down'));

      await expect(urlService.deleteUrl(9, '12')).resolves.toBeUndefined();
    });

    it('throws 404 NOT_FOUND when link is missing or owned by another user', async () => {
      urlRepo.findByIdAndUser.mockResolvedValueOnce(null);

      await expect(urlService.deleteUrl(9, '12')).rejects.toMatchObject({
        statusCode: 404,
        code: 'NOT_FOUND',
      });
      expect(redisMock.del).not.toHaveBeenCalled();
    });

    it('throws 404 NOT_FOUND on non-numeric id without hitting DB', async () => {
      await expect(urlService.deleteUrl(9, 'abc')).rejects.toMatchObject({
        statusCode: 404,
        code: 'NOT_FOUND',
      });
      expect(urlRepo.findByIdAndUser).not.toHaveBeenCalled();
    });
  });

  describe('resolve', () => {
    it('returns cached URL without querying MySQL', async () => {
      redisMock.get.mockResolvedValueOnce('https://example.com/cached');

      const target = await urlService.resolve('AbC1234');
      expect(target).toBe('https://example.com/cached');
      expect(urlRepo.findByCode).not.toHaveBeenCalled();
    });

    it('caches DB lookup for up to 3600 seconds when no expiry is set', async () => {
      urlRepo.findByCode.mockResolvedValueOnce({
        long_url: 'https://example.com/target',
        expires_at: null,
      });

      const target = await urlService.resolve('AbC1234');
      expect(target).toBe('https://example.com/target');
      expect(redisMock.set).toHaveBeenCalledWith('url:AbC1234', 'https://example.com/target', 'EX', 3600);
    });

    it('never caches past link expiry', async () => {
      urlRepo.findByCode.mockResolvedValueOnce({
        long_url: 'https://example.com/future',
        expires_at: new Date(Date.now() + 120_500),
      });

      const target = await urlService.resolve('AbC1234');
      expect(target).toBe('https://example.com/future');
      const ttl = redisMock.set.mock.calls[0][3];
      expect(ttl).toBeGreaterThan(100);
      expect(ttl).toBeLessThanOrEqual(120);
    });

    it('falls back to MySQL when Redis get and set fail', async () => {
      redisMock.get.mockRejectedValueOnce(new Error('Redis down'));
      redisMock.set.mockRejectedValueOnce(new Error('Redis down'));
      urlRepo.findByCode.mockResolvedValueOnce({
        long_url: 'https://example.com/fallback',
        expires_at: null,
      });

      const target = await urlService.resolve('AbC1234');
      expect(target).toBe('https://example.com/fallback');
    });

    it('throws 404 NOT_FOUND when code does not exist', async () => {
      urlRepo.findByCode.mockResolvedValueOnce(null);

      await expect(urlService.resolve('missing')).rejects.toBeInstanceOf(AppError);
      urlRepo.findByCode.mockResolvedValueOnce(null);
      await expect(urlService.resolve('missing')).rejects.toMatchObject({
        statusCode: 404,
        code: 'NOT_FOUND',
      });
      expect(redisMock.set).not.toHaveBeenCalled();
    });

    it('throws 410 EXPIRED when link has expired and does not cache it', async () => {
      urlRepo.findByCode.mockResolvedValueOnce({
        long_url: 'https://example.com/old',
        expires_at: new Date(Date.now() - 1000),
      });

      await expect(urlService.resolve('expired')).rejects.toMatchObject({
        statusCode: 410,
        code: 'EXPIRED',
      });
      expect(redisMock.set).not.toHaveBeenCalled();
    });
  });
});

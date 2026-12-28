import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { redisMock, urlRepoMock } = vi.hoisted(() => ({
  redisMock: {
    hincrby: vi.fn(),
    set: vi.fn(),
    exists: vi.fn(),
    rename: vi.fn(),
    hgetall: vi.fn(),
    del: vi.fn(),
    eval: vi.fn(),
  },
  urlRepoMock: {
    incrementClicksBatch: vi.fn(),
  },
}));

vi.mock('../../src/config/redis.js', () => ({ redis: redisMock }));
vi.mock('../../src/repositories/url.repo.js', () => urlRepoMock);

import {
  FLUSH_LOCK_KEY,
  FLUSHING_CLICKS_KEY,
  PENDING_CLICKS_KEY,
  flushClicks,
  recordClick,
  startClickFlush,
  stopClickFlush,
} from '../../src/services/click.service.js';

describe('click.service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    redisMock.hincrby.mockResolvedValue(1);
    redisMock.set.mockResolvedValue('OK');
    redisMock.exists.mockResolvedValue(0);
    redisMock.rename.mockResolvedValue('OK');
    redisMock.hgetall.mockResolvedValue({});
    redisMock.del.mockResolvedValue(1);
    redisMock.eval.mockResolvedValue(1);
    urlRepoMock.incrementClicksBatch.mockResolvedValue(undefined);
  });

  afterEach(() => {
    stopClickFlush();
    vi.useRealTimers();
  });

  it('recordClick increments clicks:pending and swallows Redis errors', async () => {
    await recordClick('AbC1234');
    expect(redisMock.hincrby).toHaveBeenCalledWith(PENDING_CLICKS_KEY, 'AbC1234', 1);

    redisMock.hincrby.mockRejectedValueOnce(new Error('Redis down'));
    await expect(recordClick('AbC1234')).resolves.toBeUndefined();
  });

  it('skips flush when another instance holds the lock', async () => {
    redisMock.set.mockResolvedValueOnce(null);

    const res = await flushClicks();

    expect(res).toEqual({ flushed: 0, skipped: true });
    expect(redisMock.rename).not.toHaveBeenCalled();
    expect(urlRepoMock.incrementClicksBatch).not.toHaveBeenCalled();
    expect(redisMock.eval).not.toHaveBeenCalled();
  });

  it('returns cleanly when clicks:pending does not exist', async () => {
    redisMock.rename.mockRejectedValueOnce(new Error('ERR no such key'));

    const res = await flushClicks();

    expect(res).toEqual({ flushed: 0, skipped: false });
    expect(urlRepoMock.incrementClicksBatch).not.toHaveBeenCalled();
    expect(redisMock.del).not.toHaveBeenCalled();
    expect(redisMock.eval).toHaveBeenCalledWith(expect.any(String), 1, FLUSH_LOCK_KEY, expect.any(String));
  });

  it('renames clicks:pending to clicks:flushing, commits batch, deletes key, and releases lock', async () => {
    redisMock.hgetall.mockResolvedValueOnce({ AbC1234: '3', ZyX9876: '5', badVal: '0' });

    const res = await flushClicks();

    expect(redisMock.rename).toHaveBeenCalledWith(PENDING_CLICKS_KEY, FLUSHING_CLICKS_KEY);
    expect(urlRepoMock.incrementClicksBatch).toHaveBeenCalledWith([
      ['AbC1234', 3],
      ['ZyX9876', 5],
    ]);
    expect(redisMock.del).toHaveBeenCalledWith(FLUSHING_CLICKS_KEY);
    expect(redisMock.eval).toHaveBeenCalledWith(expect.any(String), 1, FLUSH_LOCK_KEY, expect.any(String));
    expect(res).toEqual({ flushed: 8, skipped: false });
  });

  it('processes leftover clicks:flushing before renaming pending clicks', async () => {
    redisMock.exists.mockResolvedValueOnce(1);
    redisMock.hgetall.mockResolvedValueOnce({ oldCode: '4' });

    const res = await flushClicks();

    expect(redisMock.rename).not.toHaveBeenCalled();
    expect(urlRepoMock.incrementClicksBatch).toHaveBeenCalledWith([['oldCode', 4]]);
    expect(redisMock.del).toHaveBeenCalledWith(FLUSHING_CLICKS_KEY);
    expect(res).toEqual({ flushed: 4, skipped: false });
  });

  it('keeps clicks:flushing if MySQL transaction fails and still releases lock', async () => {
    redisMock.hgetall.mockResolvedValueOnce({ AbC1234: '2' });
    urlRepoMock.incrementClicksBatch.mockRejectedValueOnce(new Error('DB dead'));

    await expect(flushClicks()).rejects.toThrow('DB dead');
    expect(redisMock.del).not.toHaveBeenCalled();
    expect(redisMock.eval).toHaveBeenCalledTimes(1);
  });

  it('startClickFlush runs flushClicks every 10 seconds until stopped', async () => {
    vi.useFakeTimers();
    redisMock.hgetall.mockResolvedValue({ AbC1234: '1' });

    startClickFlush(10_000);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(redisMock.set).toHaveBeenCalledTimes(1);

    stopClickFlush();
    await vi.advanceTimersByTimeAsync(20_000);
    expect(redisMock.set).toHaveBeenCalledTimes(1);
  });
});

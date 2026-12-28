import { randomUUID } from 'node:crypto';
import { redis } from '../config/redis.js';
import * as urlRepo from '../repositories/url.repo.js';

export const PENDING_CLICKS_KEY = 'clicks:pending';
export const FLUSHING_CLICKS_KEY = 'clicks:flushing';
export const FLUSH_LOCK_KEY = 'flush:lock';
const FLUSH_LOCK_TTL_SEC = 30;
const FLUSH_INTERVAL_MS = 10_000;

const RELEASE_LOCK_SCRIPT = `
if redis.call('get', KEYS[1]) == ARGV[1] then
  return redis.call('del', KEYS[1])
else
  return 0
end
`;

let flushTimer = null;
let flushingInProcess = false;

export function recordClick(code) {
  return redis.hincrby(PENDING_CLICKS_KEY, code, 1).catch(() => {});
}

async function releaseLock(token) {
  try {
    await redis.eval(RELEASE_LOCK_SCRIPT, 1, FLUSH_LOCK_KEY, token);
  } catch {
    // Lock has a TTL and will expire automatically if Redis is unavailable
  }
}

export async function flushClicks() {
  if (flushingInProcess) return { flushed: 0, skipped: true };
  flushingInProcess = true;

  const token = randomUUID();
  let lockAcquired = false;

  try {
    const ok = await redis.set(FLUSH_LOCK_KEY, token, 'EX', FLUSH_LOCK_TTL_SEC, 'NX');
    if (ok !== 'OK') return { flushed: 0, skipped: true };
    lockAcquired = true;

    const hasLeftover = await redis.exists(FLUSHING_CLICKS_KEY);
    if (!hasLeftover) {
      try {
        await redis.rename(PENDING_CLICKS_KEY, FLUSHING_CLICKS_KEY);
      } catch (err) {
        if (err?.message?.includes('no such key')) {
          return { flushed: 0, skipped: false };
        }
        throw err;
      }
    }

    const raw = await redis.hgetall(FLUSHING_CLICKS_KEY);
    const entries = Object.entries(raw ?? {})
      .map(([code, val]) => [code, Number.parseInt(val, 10)])
      .filter(([, count]) => Number.isInteger(count) && count > 0);

    if (entries.length > 0) {
      await urlRepo.incrementClicksBatch(entries);
    }

    await redis.del(FLUSHING_CLICKS_KEY);
    const total = entries.reduce((sum, [, count]) => sum + count, 0);
    return { flushed: total, skipped: false };
  } finally {
    if (lockAcquired) {
      await releaseLock(token);
    }
    flushingInProcess = false;
  }
}

export function startClickFlush(intervalMs = FLUSH_INTERVAL_MS) {
  if (flushTimer) return flushTimer;
  flushTimer = setInterval(() => {
    flushClicks().catch((err) => {
      console.error('Click flush error:', err.message || err.code || err.name);
    });
  }, intervalMs);
  flushTimer.unref?.();
  return flushTimer;
}

export function stopClickFlush() {
  if (!flushTimer) return;
  clearInterval(flushTimer);
  flushTimer = null;
}

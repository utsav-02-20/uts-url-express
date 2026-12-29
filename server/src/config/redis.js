import Redis from 'ioredis';
import { env } from './env.js';

export const redis = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: 1,
  enableOfflineQueue: false,
  commandTimeout: env.REDIS_COMMAND_TIMEOUT_MS,
});

redis.on('error', (err) => {
  if (env.NODE_ENV !== 'test') {
    console.error('Redis error:', err.message || err.code || err.name);
  }
});

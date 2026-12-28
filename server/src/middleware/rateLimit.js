import { redis } from '../config/redis.js';

export const rateLimit = (name, max, sec) => async (req, res, next) => {
  const key = `rl:${name}:${req.userId ?? req.ip}`;
  try {
    const result = await redis.multi().incr(key).expire(key, sec, 'NX').exec();
    const count = result?.[0]?.[1];
    if (typeof count === 'number' && count > max) {
      return res
        .set('Retry-After', String(sec))
        .status(429)
        .json({
          error: {
            code: 'RATE_LIMITED',
            message: 'Too many requests, please try again later',
          },
        });
    }
  } catch {
    // Redis down: allow the request
  }
  next();
};

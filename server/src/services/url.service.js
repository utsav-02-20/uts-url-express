import { env } from '../config/env.js';
import * as urlRepo from '../repositories/url.repo.js';
import { AppError } from '../utils/AppError.js';
import { makeCode } from '../utils/code.js';

const MAX_ATTEMPTS = 3;

export async function createUrl(userId, longUrl, expiresAt = null) {
  if (!longUrl || typeof longUrl !== 'string' || !longUrl.trim()) {
    throw new AppError(400, 'VALIDATION_ERROR', 'longUrl is required');
  }

  let normalizedExpiresAt = null;
  if (expiresAt !== null && expiresAt !== undefined && expiresAt !== '') {
    const parsed = new Date(expiresAt);
    if (Number.isNaN(parsed.getTime())) {
      throw new AppError(400, 'VALIDATION_ERROR', 'expiresAt must be a valid datetime');
    }
    normalizedExpiresAt = parsed;
  }

  const trimmedUrl = longUrl.trim();

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const code = makeCode();
    try {
      const created = await urlRepo.insert({
        userId,
        code,
        longUrl: trimmedUrl,
        expiresAt: normalizedExpiresAt,
      });
      return {
        id: created.id,
        code,
        shortUrl: `${env.BASE_URL}/${code}`,
        longUrl: trimmedUrl,
        expiresAt: normalizedExpiresAt ? normalizedExpiresAt.toISOString() : null,
      };
    } catch (err) {
      if (err?.code !== 'ER_DUP_ENTRY') throw err;
    }
  }

  throw new AppError(503, 'CODE_GENERATION_FAILED', 'Failed to generate a unique short code');
}

export async function resolve(code) {
  const row = await urlRepo.findByCode(code);
  if (!row) {
    throw new AppError(404, 'NOT_FOUND', 'Short link not found');
  }

  if (row.expires_at && new Date(row.expires_at) <= new Date()) {
    throw new AppError(410, 'EXPIRED', 'Short link has expired');
  }

  return row.long_url;
}

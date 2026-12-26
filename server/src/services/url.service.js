import { env } from '../config/env.js';
import * as urlRepo from '../repositories/url.repo.js';
import { AppError } from '../utils/AppError.js';
import { makeCode } from '../utils/code.js';

const MAX_ATTEMPTS = 3;
const PAGE_SIZE = 20;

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

export async function listUrls(userId, rawPage = 1) {
  const parsed = Number.parseInt(String(rawPage), 10);
  const page = Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
  const offset = (page - 1) * PAGE_SIZE;

  const [rows, total] = await Promise.all([
    urlRepo.findByUser({ userId, limit: PAGE_SIZE, offset }),
    urlRepo.countByUser(userId),
  ]);

  const items = rows.map((row) => ({
    id: row.id,
    code: row.code,
    shortUrl: `${env.BASE_URL}/${row.code}`,
    longUrl: row.long_url,
    clicks: Number(row.clicks ?? 0),
    expiresAt: row.expires_at ? new Date(row.expires_at).toISOString() : null,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : null,
  }));

  return {
    items,
    page,
    pageSize: PAGE_SIZE,
    total,
  };
}

export async function deleteUrl(userId, rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(404, 'NOT_FOUND', 'Short link not found');
  }

  const deleted = await urlRepo.deleteByIdAndUser({ id, userId });
  if (!deleted) {
    throw new AppError(404, 'NOT_FOUND', 'Short link not found');
  }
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

import { createHash, randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import * as tokenRepo from '../repositories/token.repo.js';
import * as userRepo from '../repositories/user.repo.js';
import { AppError } from '../utils/AppError.js';

const BCRYPT_ROUNDS = 10;
const ACCESS_TTL = '15m';
const REFRESH_TTL = '7d';
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function signAccessToken(userId) {
  return jwt.sign({ sub: String(userId) }, env.ACCESS_SECRET, { expiresIn: ACCESS_TTL });
}

function signRefreshToken(userId) {
  return jwt.sign({ sub: String(userId) }, env.REFRESH_SECRET, {
    expiresIn: REFRESH_TTL,
    jwtid: randomUUID(),
  });
}

export function verifyAccess(token) {
  try {
    const payload = jwt.verify(token, env.ACCESS_SECRET);
    const sub = Number(payload.sub);
    if (!Number.isInteger(sub) || sub <= 0) {
      throw new AppError(401, 'UNAUTHORIZED', 'Invalid access token');
    }
    return { sub };
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(401, 'UNAUTHORIZED', 'Invalid or expired access token');
  }
}

export function verifyRefresh(token) {
  if (!token || typeof token !== 'string') {
    throw new AppError(401, 'UNAUTHORIZED', 'Missing refresh token');
  }
  try {
    const payload = jwt.verify(token, env.REFRESH_SECRET);
    const sub = Number(payload.sub);
    if (!Number.isInteger(sub) || sub <= 0) {
      throw new AppError(401, 'UNAUTHORIZED', 'Invalid refresh token');
    }
    return { sub };
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(401, 'UNAUTHORIZED', 'Invalid or expired refresh token');
  }
}

async function issueTokens(userId) {
  const accessToken = signAccessToken(userId);
  const refreshToken = signRefreshToken(userId);
  const expiresAt = new Date(Date.now() + REFRESH_TTL_MS);

  await tokenRepo.insert({
    userId,
    tokenHash: sha256(refreshToken),
    expiresAt,
  });

  return { accessToken, refreshToken };
}

function normalizeEmail(email) {
  if (!email || typeof email !== 'string' || !email.trim()) {
    throw new AppError(400, 'VALIDATION_ERROR', 'email is required');
  }
  return email.trim().toLowerCase();
}

function validatePassword(password) {
  if (!password || typeof password !== 'string') {
    throw new AppError(400, 'VALIDATION_ERROR', 'password is required');
  }
  if (password.length < 8) {
    throw new AppError(400, 'VALIDATION_ERROR', 'password must be at least 8 characters');
  }
}

export async function register(email, password) {
  const normalizedEmail = normalizeEmail(email);
  validatePassword(password);

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  try {
    return await userRepo.create({ email: normalizedEmail, passwordHash });
  } catch (err) {
    if (err?.code === 'ER_DUP_ENTRY') {
      throw new AppError(409, 'EMAIL_EXISTS', 'Email is already registered');
    }
    throw err;
  }
}

export async function login(email, password) {
  const normalizedEmail = normalizeEmail(email);
  if (!password || typeof password !== 'string') {
    throw new AppError(400, 'VALIDATION_ERROR', 'password is required');
  }

  const user = await userRepo.findByEmail(normalizedEmail);
  if (!user) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const matches = await bcrypt.compare(password, user.password_hash);
  if (!matches) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const tokens = await issueTokens(user.id);
  return {
    user: { id: user.id, email: user.email },
    ...tokens,
  };
}

export async function refresh(token) {
  const { sub } = verifyRefresh(token);
  const claimed = await tokenRepo.revokeIfActive(sha256(token));
  if (!claimed) {
    await tokenRepo.revokeAll(sub);
    throw new AppError(401, 'TOKEN_REUSED', 'Refresh token has been revoked or reused');
  }
  return issueTokens(sub);
}

export async function logout(token) {
  if (!token || typeof token !== 'string') return;
  await tokenRepo.revokeIfActive(sha256(token));
}

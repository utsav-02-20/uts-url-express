import { env } from '../config/env.js';
import * as authService from '../services/auth.service.js';

const REFRESH_COOKIE = 'refreshToken';
const REFRESH_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'strict',
    path: '/auth',
    secure: env.NODE_ENV === 'production',
  };
}

export async function register(req, res) {
  const { email, password } = req.body ?? {};
  const user = await authService.register(email, password);
  res.status(201).json(user);
}

export async function login(req, res) {
  const { email, password } = req.body ?? {};
  const { user, accessToken, refreshToken } = await authService.login(email, password);
  res.cookie(REFRESH_COOKIE, refreshToken, {
    ...cookieOptions(),
    maxAge: REFRESH_MAX_AGE_MS,
  });
  res.status(200).json({ user, accessToken });
}

export async function refresh(req, res) {
  const token = req.cookies?.[REFRESH_COOKIE];
  try {
    const { accessToken, refreshToken } = await authService.refresh(token);
    res.cookie(REFRESH_COOKIE, refreshToken, {
      ...cookieOptions(),
      maxAge: REFRESH_MAX_AGE_MS,
    });
    res.status(200).json({ accessToken });
  } catch (err) {
    res.clearCookie(REFRESH_COOKIE, cookieOptions());
    throw err;
  }
}

export async function logout(req, res) {
  const token = req.cookies?.[REFRESH_COOKIE];
  await authService.logout(token);
  res.clearCookie(REFRESH_COOKIE, cookieOptions());
  res.status(204).end();
}

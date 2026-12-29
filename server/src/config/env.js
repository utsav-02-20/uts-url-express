import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(import.meta.dirname, '../../../.env') });
dotenv.config();

const rawBaseUrl = process.env.BASE_URL?.trim();
const baseUrl =
  rawBaseUrl && rawBaseUrl !== '/' ? rawBaseUrl.replace(/\/+$/, '') : 'http://localhost:3000';

const isProd = (process.env.NODE_ENV ?? 'development') === 'production';

function requiredSecret(name, devFallback) {
  const value = process.env[name]?.trim();
  if (value) return value;
  if (isProd) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return devFallback;
}

export const env = {
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  PORT: Number(process.env.PORT ?? 3000),
  BASE_URL: baseUrl,
  DB_HOST: process.env.DB_HOST ?? 'localhost',
  DB_PORT: Number(process.env.DB_PORT ?? 3306),
  DB_USER: process.env.DB_USER ?? 'app',
  DB_PASSWORD: process.env.DB_PASSWORD ?? 'change-me',
  DB_NAME: process.env.DB_NAME ?? 'shortener',
  DB_SSL:
    process.env.DB_SSL !== undefined
      ? process.env.DB_SSL === 'true'
      : (process.env.DB_HOST ?? '').endsWith('.tidbcloud.com'),
  REDIS_URL: process.env.REDIS_URL ?? 'redis://localhost:6379',
  REDIS_COMMAND_TIMEOUT_MS: Number(process.env.REDIS_COMMAND_TIMEOUT_MS ?? 1500),
  COOKIE_SECURE:
    process.env.COOKIE_SECURE !== undefined
      ? process.env.COOKIE_SECURE === 'true'
      : isProd,
  COOKIE_SAME_SITE: (process.env.COOKIE_SAME_SITE ?? 'strict').toLowerCase(),
  CLIENT_ORIGINS: (process.env.CLIENT_ORIGIN ?? '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean),
  ACCESS_SECRET: requiredSecret('ACCESS_SECRET', 'dev-access-secret-change-in-production'),
  REFRESH_SECRET: requiredSecret('REFRESH_SECRET', 'dev-refresh-secret-change-in-production'),
};

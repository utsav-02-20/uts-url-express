import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(import.meta.dirname, '../../../.env') });
dotenv.config();

const rawBaseUrl = process.env.BASE_URL?.trim();
const baseUrl =
  rawBaseUrl && rawBaseUrl !== '/' ? rawBaseUrl.replace(/\/+$/, '') : 'http://localhost:3000';

export const env = {
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  PORT: Number(process.env.PORT ?? 3000),
  BASE_URL: baseUrl,
  DB_HOST: process.env.DB_HOST ?? 'localhost',
  DB_PORT: Number(process.env.DB_PORT ?? 3306),
  DB_USER: process.env.DB_USER ?? 'app',
  DB_PASSWORD: process.env.DB_PASSWORD ?? 'change-me',
  DB_NAME: process.env.DB_NAME ?? 'shortener',
  TEMP_USER_ID: Number(process.env.TEMP_USER_ID ?? 1),
};

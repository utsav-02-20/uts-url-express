import mysql from 'mysql2/promise';
import { env } from './env.js';

export const pool = mysql.createPool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  timezone: 'Z',
  ...(env.DB_SSL
    ? { ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true } }
    : { allowPublicKeyRetrieval: true }),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

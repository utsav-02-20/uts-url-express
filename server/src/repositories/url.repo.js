import { pool } from '../config/db.js';

export async function insert({ userId, code, longUrl, expiresAt = null }) {
  const [result] = await pool.execute(
    'INSERT INTO urls (user_id, code, long_url, expires_at) VALUES (?, ?, ?, ?)',
    [userId, code, longUrl, expiresAt],
  );
  return {
    id: result.insertId,
    userId,
    code,
    longUrl,
    expiresAt,
  };
}

export async function findByCode(code) {
  const [rows] = await pool.execute(
    'SELECT id, user_id, code, long_url, clicks, expires_at, created_at FROM urls WHERE code = ? LIMIT 1',
    [code],
  );
  return rows[0] ?? null;
}

import { pool } from '../config/db.js';

export async function insert({ userId, tokenHash, expiresAt }) {
  const [result] = await pool.execute(
    'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)',
    [userId, tokenHash, expiresAt],
  );
  return {
    id: result.insertId,
    userId,
    tokenHash,
    expiresAt,
  };
}

export async function revokeIfActive(tokenHash) {
  const [result] = await pool.execute(
    'UPDATE refresh_tokens SET revoked_at = UTC_TIMESTAMP() WHERE token_hash = ? AND revoked_at IS NULL',
    [tokenHash],
  );
  return result.affectedRows === 1;
}

export async function revokeAll(userId) {
  const [result] = await pool.execute(
    'UPDATE refresh_tokens SET revoked_at = UTC_TIMESTAMP() WHERE user_id = ? AND revoked_at IS NULL',
    [userId],
  );
  return result.affectedRows;
}

import { pool } from '../config/db.js';

export async function insert({ userId, code, longUrl, linkType = 'url', expiresAt = null }) {
  const [result] = await pool.execute(
    'INSERT INTO urls (user_id, code, long_url, link_type, expires_at) VALUES (?, ?, ?, ?, ?)',
    [userId, code, longUrl, linkType, expiresAt],
  );
  return {
    id: result.insertId,
    userId,
    code,
    longUrl,
    linkType,
    expiresAt,
  };
}

export async function findByCode(code) {
  const [rows] = await pool.execute(
    'SELECT id, user_id, code, long_url, link_type, clicks, expires_at, created_at FROM urls WHERE code = ? LIMIT 1',
    [code],
  );
  return rows[0] ?? null;
}

export async function findByIdAndUser({ id, userId }) {
  const [rows] = await pool.execute(
    'SELECT id, user_id, code, long_url, link_type, clicks, expires_at, created_at FROM urls WHERE id = ? AND user_id = ? LIMIT 1',
    [id, userId],
  );
  return rows[0] ?? null;
}

export async function findByUser({ userId, limit, offset }) {
  const [rows] = await pool.query(
    `SELECT id, user_id, code, long_url, link_type, clicks, expires_at, created_at
     FROM urls
     WHERE user_id = ?
     ORDER BY created_at DESC, id DESC
     LIMIT ? OFFSET ?`,
    [userId, Number(limit), Number(offset)],
  );
  return rows;
}

export async function countByUser(userId) {
  const [rows] = await pool.execute(
    'SELECT COUNT(*) AS total FROM urls WHERE user_id = ?',
    [userId],
  );
  return Number(rows[0]?.total ?? 0);
}

export async function deleteByIdAndUser({ id, userId }) {
  const [result] = await pool.execute(
    'DELETE FROM urls WHERE id = ? AND user_id = ?',
    [id, userId],
  );
  return result.affectedRows === 1;
}

export async function incrementClicksBatch(entries) {
  if (!entries.length) return;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    for (const [code, count] of entries) {
      await conn.execute(
        'UPDATE urls SET clicks = clicks + ? WHERE code = ?',
        [count, code],
      );
    }
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

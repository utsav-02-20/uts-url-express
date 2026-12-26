import { pool } from '../config/db.js';

export async function create({ email, passwordHash }) {
  const [result] = await pool.execute(
    'INSERT INTO users (email, password_hash) VALUES (?, ?)',
    [email, passwordHash],
  );
  return {
    id: result.insertId,
    email,
  };
}

export async function findByEmail(email) {
  const [rows] = await pool.execute(
    'SELECT id, email, password_hash, created_at FROM users WHERE email = ? LIMIT 1',
    [email],
  );
  return rows[0] ?? null;
}

export async function findById(id) {
  const [rows] = await pool.execute(
    'SELECT id, email, created_at FROM users WHERE id = ? LIMIT 1',
    [id],
  );
  return rows[0] ?? null;
}

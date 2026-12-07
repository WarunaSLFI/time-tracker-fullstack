import pg from 'pg';
import { config } from '../config.js';

// One shared pool of database connections for the whole app.
export const pool = new pg.Pool({ connectionString: config.databaseUrl });

// Small helper: run a parameterized query and return the rows.
export async function query(text, params = []) {
  const result = await pool.query(text, params);
  return result.rows;
}

// Runs fn(client) inside a transaction: COMMIT if it succeeds, ROLLBACK if it throws.
export async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

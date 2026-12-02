import pg from 'pg';
import { config } from '../config.js';

// One shared pool of database connections for the whole app.
export const pool = new pg.Pool({ connectionString: config.databaseUrl });

// Small helper: run a parameterized query and return the rows.
export async function query(text, params = []) {
  const result = await pool.query(text, params);
  return result.rows;
}

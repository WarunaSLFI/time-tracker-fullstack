// Safe database setup for deployments.
// Creates the tables and sample data ONLY if the database is still empty.
// Unlike db-init.js, it never deletes existing data.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../src/db/pool.js';

const dbDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../db');

try {
  const { rows } = await pool.query("SELECT to_regclass('public.tasks') AS table_name");
  if (rows[0].table_name) {
    console.log('Database already set up, nothing to do.');
  } else {
    for (const name of ['schema.sql', 'seed.sql']) {
      await pool.query(await fs.readFile(path.join(dbDir, name), 'utf8'));
      console.log(`Ran ${name}`);
    }
    console.log('Database ready.');
  }
} catch (err) {
  console.error('Database setup failed:', err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}

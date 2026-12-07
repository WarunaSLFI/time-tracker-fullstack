// Safe database setup for deployments.
// An empty database gets the tables and sample data.
// An existing one only gets the migrations it has not run yet (db/migrations).
// Unlike db-init.js, it never deletes existing data.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runMigrations } from '../src/db/migrate.js';
import { pool } from '../src/db/pool.js';

const dbDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../db');

try {
  const { rows } = await pool.query("SELECT to_regclass('public.tasks') AS table_name");
  if (rows[0].table_name) {
    const applied = await runMigrations(pool);
    console.log(applied.length ? `Applied migrations: ${applied.join(', ')}` : 'Database up to date, nothing to do.');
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

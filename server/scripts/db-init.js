// Creates the tables and (unless --no-seed is given) adds the sample data.
// Usage: npm run db:init   or   npm run db:init -- --no-seed
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../src/db/pool.js';

const dbDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../db');
const withSeed = !process.argv.includes('--no-seed');

async function runFile(name) {
  const sql = await fs.readFile(path.join(dbDir, name), 'utf8');
  await pool.query(sql);
  console.log(`Ran ${name}`);
}

try {
  await runFile('schema.sql');
  if (withSeed) {
    await runFile('seed.sql');
  }
  console.log('Database ready.');
} catch (err) {
  console.error('Database setup failed:', err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}

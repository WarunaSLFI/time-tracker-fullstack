import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { pool } from '../src/db/pool.js';

const dbDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../db');

// One app instance for the tests. Supertest calls it without opening a port.
export const api = request(createApp());

// Puts the test database back to the known sample data before each test.
export async function resetDb() {
  const schema = await fs.readFile(path.join(dbDir, 'schema.sql'), 'utf8');
  const seed = await fs.readFile(path.join(dbDir, 'seed.sql'), 'utf8');
  await pool.query(schema);
  await pool.query(seed);
}

export function closeDb() {
  return pool.end();
}

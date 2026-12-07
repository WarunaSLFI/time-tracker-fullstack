import { resetDb, closeDb } from './helpers.js';
import { pool } from '../src/db/pool.js';
import { runMigrations } from '../src/db/migrate.js';

// The schema as it was before the task_tags table: tags as text on the task.
const OLD_SCHEMA = `
  DROP TABLE IF EXISTS schema_migrations, task_tags, timestamps, tasks, tags, options CASCADE;
  CREATE TABLE tags (id SERIAL PRIMARY KEY, name TEXT NOT NULL, additional_data TEXT NOT NULL DEFAULT '');
  CREATE TABLE tasks (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    tags TEXT NOT NULL DEFAULT '',
    additional_data TEXT NOT NULL DEFAULT ''
  );
  INSERT INTO tags (name) VALUES ('school'), ('work'), ('coding');
  INSERT INTO tasks (name, tags) VALUES
    ('Study', '3,1'),
    ('Shift', '2,2'),   -- repeated id
    ('Old', '1,9'),     -- tag 9 was deleted long ago
    ('None', '');
`;

afterAll(async () => {
  await resetDb();
  await closeDb();
});

test('moves comma-separated tags into task_tags and drops the old column', async () => {
  await pool.query(OLD_SCHEMA);

  expect(await runMigrations(pool)).toEqual(['001_task_tags']);

  const { rows: links } = await pool.query(
    'SELECT task_id, tag_id, position FROM task_tags ORDER BY task_id, position',
  );
  expect(links).toEqual([
    { task_id: 1, tag_id: 3, position: 0 },
    { task_id: 1, tag_id: 1, position: 1 },
    { task_id: 2, tag_id: 2, position: 0 },
    { task_id: 3, tag_id: 1, position: 0 },
  ]);

  const { rows: columns } = await pool.query(
    "SELECT column_name FROM information_schema.columns WHERE table_name = 'tasks' ORDER BY ordinal_position",
  );
  expect(columns.map((column) => column.column_name)).toEqual(['id', 'name', 'additional_data']);

  // Running it again does nothing.
  expect(await runMigrations(pool)).toEqual([]);
});

test('a fresh database from schema.sql already counts the migration as done', async () => {
  await resetDb();
  expect(await runMigrations(pool)).toEqual([]);
});

import { query } from '../db/pool.js';
import { buildUpdate, syncIdSequence } from '../db/helpers.js';

const FIELDS = ['name', 'tags', 'additional_data'];

export function listTasks() {
  return query('SELECT * FROM tasks ORDER BY id');
}

export async function getTask(id) {
  const rows = await query('SELECT * FROM tasks WHERE id = $1', [id]);
  return rows[0] ?? null;
}

export async function createTask({ name, tags = '', additional_data = '' }) {
  const rows = await query(
    'INSERT INTO tasks (name, tags, additional_data) VALUES ($1, $2, $3) RETURNING id',
    [name, tags, additional_data],
  );
  return rows[0].id;
}

// PUT: create the task with this id, or replace it completely if it exists.
export async function replaceTask(id, { name, tags = '', additional_data = '' }) {
  await query(
    `INSERT INTO tasks (id, name, tags, additional_data) VALUES ($1, $2, $3, $4)
     ON CONFLICT (id) DO UPDATE
     SET name = EXCLUDED.name, tags = EXCLUDED.tags, additional_data = EXCLUDED.additional_data`,
    [id, name, tags, additional_data],
  );
  await syncIdSequence('tasks');
  return id;
}

// PATCH: change only the fields that were sent. Returns false if not found.
export async function updateTask(id, changes) {
  const { setClause, values } = buildUpdate(changes, FIELDS);
  if (!setClause) {
    return (await getTask(id)) !== null;
  }
  const rows = await query(
    `UPDATE tasks SET ${setClause} WHERE id = $${values.length + 1} RETURNING id`,
    [...values, id],
  );
  return rows.length > 0;
}

export async function deleteTask(id) {
  const rows = await query('DELETE FROM tasks WHERE id = $1 RETURNING id', [id]);
  return rows.length > 0;
}

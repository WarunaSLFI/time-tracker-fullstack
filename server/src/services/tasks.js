import { query, withTransaction } from '../db/pool.js';
import { buildUpdate, syncIdSequence } from '../db/helpers.js';
import { HttpError } from '../utils/http.js';

const FIELDS = ['name', 'additional_data'];
const MAX_INT = 2147483647;

// Tags live in the task_tags table. The API still gives them as "1,4",
// in the order they were added, so the client did not have to change.
const SELECT_TASKS = `
  SELECT t.id, t.name,
         COALESCE(string_agg(tt.tag_id::text, ',' ORDER BY tt.position), '') AS tags,
         t.additional_data
  FROM tasks t
  LEFT JOIN task_tags tt ON tt.task_id = t.id`;

// "1,4,1" -> [1, 4] (repeated ids are dropped, the order is kept)
function parseTagIds(tags) {
  if (!tags) return [];
  return [...new Set(tags.split(',').map(Number))];
}

// Replaces all tags of a task. Unknown tag ids give a 400 that names them.
async function setTaskTags(client, taskId, tags) {
  const tagIds = parseTagIds(tags);
  await client.query('DELETE FROM task_tags WHERE task_id = $1', [taskId]);
  if (tagIds.length === 0) return;

  // Ids too big for an INTEGER column can't exist, so they are reported as unknown too.
  const inRange = tagIds.filter((id) => id <= MAX_INT);
  const { rows } = await client.query('SELECT id FROM tags WHERE id = ANY($1::int[])', [inRange]);
  const found = new Set(rows.map((row) => row.id));
  const missing = tagIds.filter((id) => !found.has(id));
  if (missing.length > 0) {
    throw new HttpError(400, `Unknown tag id${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}`);
  }

  await client.query(
    `INSERT INTO task_tags (task_id, tag_id, position)
     SELECT $1, tag.id, tag.pos - 1 FROM unnest($2::int[]) WITH ORDINALITY AS tag (id, pos)`,
    [taskId, tagIds],
  );
}

export function listTasks() {
  return query(`${SELECT_TASKS} GROUP BY t.id ORDER BY t.id`);
}

export async function getTask(id) {
  const rows = await query(`${SELECT_TASKS} WHERE t.id = $1 GROUP BY t.id`, [id]);
  return rows[0] ?? null;
}

export function createTask({ name, tags = '', additional_data = '' }) {
  return withTransaction(async (client) => {
    const { rows } = await client.query(
      'INSERT INTO tasks (name, additional_data) VALUES ($1, $2) RETURNING id',
      [name, additional_data],
    );
    await setTaskTags(client, rows[0].id, tags);
    return rows[0].id;
  });
}

// PUT: create the task with this id, or replace it completely if it exists.
export async function replaceTask(id, { name, tags = '', additional_data = '' }) {
  await withTransaction(async (client) => {
    await client.query(
      `INSERT INTO tasks (id, name, additional_data) VALUES ($1, $2, $3)
       ON CONFLICT (id) DO UPDATE
       SET name = EXCLUDED.name, additional_data = EXCLUDED.additional_data`,
      [id, name, additional_data],
    );
    await setTaskTags(client, id, tags);
  });
  await syncIdSequence('tasks');
  return id;
}

// PATCH: change only the fields that were sent. Returns false if not found.
export function updateTask(id, changes) {
  return withTransaction(async (client) => {
    const { setClause, values } = buildUpdate(changes, FIELDS);
    const { rows } = setClause
      ? await client.query(`UPDATE tasks SET ${setClause} WHERE id = $${values.length + 1} RETURNING id`, [
          ...values,
          id,
        ])
      : await client.query('SELECT id FROM tasks WHERE id = $1 FOR UPDATE', [id]);
    if (rows.length === 0) return false;

    if (changes.tags !== undefined) {
      await setTaskTags(client, id, changes.tags);
    }
    return true;
  });
}

export async function deleteTask(id) {
  const rows = await query('DELETE FROM tasks WHERE id = $1 RETURNING id', [id]);
  return rows.length > 0;
}

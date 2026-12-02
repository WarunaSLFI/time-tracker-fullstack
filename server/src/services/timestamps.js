import { query } from '../db/pool.js';
import { buildUpdate, syncIdSequence } from '../db/helpers.js';

const FIELDS = ['timestamp', 'task', 'type'];

// The client expects times as text like "2026-12-01 09:00:00.000".
const COLUMNS = `id, to_char(timestamp, 'YYYY-MM-DD HH24:MI:SS.MS') AS timestamp, task, type`;

export function listTimestamps() {
  return query(`SELECT ${COLUMNS} FROM timestamps ORDER BY timestamp, id`);
}

export async function getTimestamp(id) {
  const rows = await query(`SELECT ${COLUMNS} FROM timestamps WHERE id = $1`, [id]);
  return rows[0] ?? null;
}

// All starts and stops of one task, oldest first. Optional type: 0 = start, 1 = stop.
export function listForTask(taskId, type) {
  if (type === undefined) {
    return query(`SELECT ${COLUMNS} FROM timestamps WHERE task = $1 ORDER BY timestamp, id`, [taskId]);
  }
  return query(
    `SELECT ${COLUMNS} FROM timestamps WHERE task = $1 AND type = $2 ORDER BY timestamp, id`,
    [taskId, type],
  );
}

export async function createTimestamp({ timestamp, task, type }) {
  const rows = await query(
    'INSERT INTO timestamps (timestamp, task, type) VALUES ($1, $2, $3) RETURNING id',
    [timestamp, task, type],
  );
  return rows[0].id;
}

// PUT: create the timestamp with this id, or replace it completely if it exists.
export async function replaceTimestamp(id, { timestamp, task, type }) {
  await query(
    `INSERT INTO timestamps (id, timestamp, task, type) VALUES ($1, $2, $3, $4)
     ON CONFLICT (id) DO UPDATE
     SET timestamp = EXCLUDED.timestamp, task = EXCLUDED.task, type = EXCLUDED.type`,
    [id, timestamp, task, type],
  );
  await syncIdSequence('timestamps');
  return id;
}

// PATCH: change only the fields that were sent. Returns false if not found.
export async function updateTimestamp(id, changes) {
  const { setClause, values } = buildUpdate(changes, FIELDS);
  if (!setClause) {
    return (await getTimestamp(id)) !== null;
  }
  const rows = await query(
    `UPDATE timestamps SET ${setClause} WHERE id = $${values.length + 1} RETURNING id`,
    [...values, id],
  );
  return rows.length > 0;
}

export async function deleteTimestamp(id) {
  const rows = await query('DELETE FROM timestamps WHERE id = $1 RETURNING id', [id]);
  return rows.length > 0;
}

import { query } from '../db/pool.js';
import { buildUpdate, syncIdSequence } from '../db/helpers.js';

const FIELDS = ['name', 'additional_data'];

export function listTags() {
  return query('SELECT * FROM tags ORDER BY id');
}

export async function getTag(id) {
  const rows = await query('SELECT * FROM tags WHERE id = $1', [id]);
  return rows[0] ?? null;
}

export async function createTag({ name, additional_data = '' }) {
  const rows = await query(
    'INSERT INTO tags (name, additional_data) VALUES ($1, $2) RETURNING id',
    [name, additional_data],
  );
  return rows[0].id;
}

// PUT: create the tag with this id, or replace it completely if it exists.
export async function replaceTag(id, { name, additional_data = '' }) {
  await query(
    `INSERT INTO tags (id, name, additional_data) VALUES ($1, $2, $3)
     ON CONFLICT (id) DO UPDATE
     SET name = EXCLUDED.name, additional_data = EXCLUDED.additional_data`,
    [id, name, additional_data],
  );
  await syncIdSequence('tags');
  return id;
}

// PATCH: change only the fields that were sent. Returns false if not found.
export async function updateTag(id, changes) {
  const { setClause, values } = buildUpdate(changes, FIELDS);
  if (!setClause) {
    return (await getTag(id)) !== null;
  }
  const rows = await query(
    `UPDATE tags SET ${setClause} WHERE id = $${values.length + 1} RETURNING id`,
    [...values, id],
  );
  return rows.length > 0;
}

export async function deleteTag(id) {
  const rows = await query('DELETE FROM tags WHERE id = $1 RETURNING id', [id]);
  return rows.length > 0;
}

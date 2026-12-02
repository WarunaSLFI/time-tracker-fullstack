import { query } from '../db/pool.js';
import { buildUpdate } from '../db/helpers.js';

const FIELDS = ['theme', 'alternative', 'own_textual_data'];

export async function getOptions(id) {
  const rows = await query('SELECT * FROM options WHERE id = $1', [id]);
  return rows[0] ?? null;
}

// PUT: create the options record, or replace it completely if it exists.
export async function replaceOptions(id, { theme = 'default', alternative = 0, own_textual_data = '' }) {
  await query(
    `INSERT INTO options (id, theme, alternative, own_textual_data) VALUES ($1, $2, $3, $4)
     ON CONFLICT (id) DO UPDATE
     SET theme = EXCLUDED.theme, alternative = EXCLUDED.alternative,
         own_textual_data = EXCLUDED.own_textual_data`,
    [id, theme, alternative, own_textual_data],
  );
  return id;
}

// PATCH: change only the fields that were sent. Returns false if not found.
export async function updateOptions(id, changes) {
  const { setClause, values } = buildUpdate(changes, FIELDS);
  if (!setClause) {
    return (await getOptions(id)) !== null;
  }
  const rows = await query(
    `UPDATE options SET ${setClause} WHERE id = $${values.length + 1} RETURNING id`,
    [...values, id],
  );
  return rows.length > 0;
}

import { query } from './pool.js';

// Builds "name = $1, tags = $2" from the allowed fields that are present.
// Only whitelisted column names are used, so the SQL stays safe.
export function buildUpdate(changes, allowedFields) {
  const fields = allowedFields.filter((field) => changes[field] !== undefined);
  const setClause = fields.map((field, i) => `${field} = $${i + 1}`).join(', ');
  const values = fields.map((field) => changes[field]);
  return { setClause, values };
}

// After inserting a row with a chosen id (PUT), move the id counter past it,
// so the next normal insert does not try to reuse the same id.
export async function syncIdSequence(table) {
  await query(
    `SELECT setval(pg_get_serial_sequence($1, 'id'), GREATEST((SELECT MAX(id) FROM ${table}), 1))`,
    [table],
  );
}

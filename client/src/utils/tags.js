/**
 * Helpers for the tag id lists stored in tasks.
 * The API stores the tags of a task as a string of tag ids joined
 * with commas, e.g. "1,4,9".
 */

/**
 * Parses a comma-separated tag id string into an array of unique ids.
 * Empty or invalid parts are ignored.
 * @param {string|null|undefined} tagString
 * @returns {number[]}
 */
export function parseTagIds(tagString) {
  const ids = String(tagString ?? '')
    .split(',')
    .map((part) => part.trim())
    .filter((part) => /^\d+$/.test(part))
    .map(Number);
  return [...new Set(ids)];
}

/** Converts an array of tag ids into the comma-separated format used by the API. */
export const serializeTagIds = (ids) => ids.join(',');

/**
 * Helpers for handling user-entered names of tasks and tags.
 */

/**
 * Normalizes a user-entered name: trims it, collapses repeated whitespace,
 * and replaces straight apostrophes (') with typographic ones (’).
 *
 * The apostrophe replacement is needed because the provided server builds its
 * SQL queries by inserting the received values inside single quotes, so a
 * straight apostrophe in a name would make the request fail.
 * The typographic apostrophe looks the same to the user and is stored safely.
 */
export function normalizeName(name) {
  return String(name ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .replaceAll("'", '’');
}

/**
 * Validates a name entered by the user.
 * @param {string} name Already normalized name.
 * @param {number} maxLength Maximum allowed length.
 * @param {string} subject What is being named, e.g. "Task name".
 * @returns {string|null} An error message, or null when the name is valid.
 */
export function validateName(name, maxLength, subject) {
  if (name.length === 0) {
    return `${subject} cannot be empty.`;
  }
  if (name.length > maxLength) {
    return `${subject} can be at most ${maxLength} characters long.`;
  }
  return null;
}

/** Compares two names case-insensitively. */
export const namesEqual = (a, b) => a.localeCompare(b, undefined, { sensitivity: 'accent' }) === 0;

/**
 * Helpers for handling user-entered names of tasks and tags.
 */

/**
 * Normalizes a user-entered name: trims it and collapses repeated whitespace.
 */
export function normalizeName(name: string | null | undefined): string {
  return String(name ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Validates a name entered by the user.
 * @param name Already normalized name.
 * @param maxLength Maximum allowed length.
 * @param subject What is being named, e.g. "Task name".
 * @returns An error message, or null when the name is valid.
 */
export function validateName(name: string, maxLength: number, subject: string): string | null {
  if (name.length === 0) {
    return `${subject} cannot be empty.`;
  }
  if (name.length > maxLength) {
    return `${subject} can be at most ${maxLength} characters long.`;
  }
  return null;
}

/** Compares two names case-insensitively. */
export const namesEqual = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: 'accent' }) === 0;

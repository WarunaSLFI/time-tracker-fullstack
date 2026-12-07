import { describe, expect, it } from 'vitest';
import { namesEqual, normalizeName, validateName } from './text.ts';

describe('normalizeName', () => {
  it('trims the name and collapses whitespace inside it', () => {
    expect(normalizeName('  Write \t the\n report  ')).toBe('Write the report');
  });

  it('turns a missing name into an empty string', () => {
    expect(normalizeName(null)).toBe('');
    expect(normalizeName(undefined)).toBe('');
  });
});

describe('validateName', () => {
  it('rejects an empty name', () => {
    expect(validateName('', 10, 'Tag name')).toBe('Tag name cannot be empty.');
  });

  it('accepts a name of exactly the maximum length and rejects a longer one', () => {
    expect(validateName('a'.repeat(10), 10, 'Tag name')).toBeNull();
    expect(validateName('a'.repeat(11), 10, 'Tag name')).toBe('Tag name can be at most 10 characters long.');
  });
});

describe('namesEqual', () => {
  it('ignores case but not accents', () => {
    expect(namesEqual('School', 'sCHOOL')).toBe(true);
    expect(namesEqual('cafe', 'café')).toBe(false);
  });
});

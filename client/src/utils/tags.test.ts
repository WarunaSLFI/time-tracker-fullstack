import { describe, expect, it } from 'vitest';
import { parseTagIds, serializeTagIds } from './tags.ts';

describe('parseTagIds', () => {
  it('parses a comma-separated id string', () => {
    expect(parseTagIds('1,4,9')).toEqual([1, 4, 9]);
  });

  it('returns no ids for an empty, null or undefined value', () => {
    expect(parseTagIds('')).toEqual([]);
    expect(parseTagIds(null)).toEqual([]);
    expect(parseTagIds(undefined)).toEqual([]);
  });

  it('skips empty parts, whitespace and parts that are not whole numbers', () => {
    expect(parseTagIds(' 1, ,4 ,,abc,-2,3.5,7,')).toEqual([1, 4, 7]);
  });

  it('keeps only the first occurrence of a repeated id', () => {
    expect(parseTagIds('4,1,4,1')).toEqual([4, 1]);
  });
});

describe('serializeTagIds', () => {
  it('joins ids with commas so that parseTagIds reads them back', () => {
    expect(serializeTagIds([3, 1, 12])).toBe('3,1,12');
    expect(serializeTagIds([])).toBe('');
    expect(parseTagIds(serializeTagIds([3, 1, 12]))).toEqual([3, 1, 12]);
  });
});

import { z } from 'zod';

// Shared pieces
const name = (max) => z.string().trim().min(1, 'cannot be empty').max(max, `can be at most ${max} characters`);
const additionalData = z.string().max(1000).default('');
const zeroOrOne = z.coerce.number().int().refine((n) => n === 0 || n === 1, 'must be 0 or 1');

// "1,4" or "" (comma-separated tag ids)
const tagIds = z.string().regex(/^(\d+(,\d+)*)?$/, 'must be comma-separated ids, e.g. "1,4"');

// "2026-12-01 09:00:00.000" (milliseconds optional)
const localTime = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(\.\d{1,3})?$/, 'must look like "YYYY-MM-DD HH:mm:ss.SSS"');

export const taskSchema = z.object({
  name: name(100),
  tags: tagIds.default(''),
  additional_data: additionalData,
});

export const tagSchema = z.object({
  name: name(40),
  additional_data: additionalData,
});

export const timestampSchema = z.object({
  timestamp: localTime,
  task: z.coerce.number().int().positive(),
  type: zeroOrOne,
});

export const optionsSchema = z.object({
  theme: z.enum(['default', 'dark', 'contrast'], 'must be default, dark or contrast').default('default'),
  alternative: zeroOrOne.default(0),
  own_textual_data: z.string().max(10000).default(''),
});

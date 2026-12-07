import { describe, expect, it } from 'vitest';
import {
  addDays,
  formatClock,
  formatDayLabel,
  formatDuration,
  formatShortDuration,
  listDays,
  MS_PER_HOUR,
  MS_PER_MINUTE,
  MS_PER_SECOND,
  parseLocalDate,
  parseLocalDateTime,
  startOfNextMonth,
  startOfWeek,
  todaySoFar,
  toDateTimeInputValue,
  toServerTimestamp,
} from './time.ts';

// The tests run in the Europe/Helsinki time zone (see vite.config.ts).
const local = (year: number, month: number, day: number, hours = 0, minutes = 0, seconds = 0, ms = 0) =>
  new Date(year, month - 1, day, hours, minutes, seconds, ms).getTime();

describe('parseLocalDateTime', () => {
  it('parses the server timestamp format as local time', () => {
    expect(parseLocalDateTime('2026-10-29 14:05:03.007')).toBe(local(2026, 10, 29, 14, 5, 3, 7));
  });

  it('accepts the datetime-local input format and short fractions', () => {
    expect(parseLocalDateTime('2026-10-29T14:05')).toBe(local(2026, 10, 29, 14, 5));
    expect(parseLocalDateTime('2026-10-29 14:05:03.5')).toBe(local(2026, 10, 29, 14, 5, 3, 500));
  });

  it('returns NaN for missing or malformed values', () => {
    for (const text of ['', null, undefined, 'yesterday', '2026-10-29', '2026-10-29 14:05:03Z', '29.10.2026 14:05']) {
      expect(parseLocalDateTime(text)).toBeNaN();
    }
  });
});

describe('parseLocalDate', () => {
  it('parses a date input value as local midnight', () => {
    expect(parseLocalDate('2026-03-29')).toBe(local(2026, 3, 29));
    expect(parseLocalDate('2026-3-29')).toBeNaN();
  });
});

describe('formatting points in time', () => {
  it('writes server timestamps with zero padding that parse back to the same time', () => {
    const time = local(2026, 1, 2, 3, 4, 5, 6);
    expect(toServerTimestamp(time)).toBe('2026-01-02 03:04:05.006');
    expect(parseLocalDateTime(toServerTimestamp(time))).toBe(time);
    expect(toDateTimeInputValue(time)).toBe('2026-01-02T03:04:05');
  });

  it('formats day labels', () => {
    expect(formatDayLabel(local(2026, 10, 29, 23, 59))).toBe('Thu 29 Oct');
  });
});

describe('formatting durations', () => {
  it('formats durations in hours, minutes and seconds, rounding down to whole seconds', () => {
    expect(formatDuration(0)).toBe('0 s');
    expect(formatDuration(59_999)).toBe('59 s');
    expect(formatDuration(61 * MS_PER_SECOND)).toBe('1 min 01 s');
    expect(formatDuration(3 * MS_PER_HOUR + 5 * MS_PER_MINUTE + 7 * MS_PER_SECOND)).toBe('3 h 05 min 07 s');
    expect(formatDuration(-5000)).toBe('0 s');
  });

  it('formats short chart labels', () => {
    expect(formatShortDuration(40 * MS_PER_SECOND)).toBe('40 s');
    expect(formatShortDuration(25 * MS_PER_MINUTE + 59 * MS_PER_SECOND)).toBe('25 min');
    expect(formatShortDuration(1.5 * MS_PER_HOUR)).toBe('1.5 h');
  });

  it('formats a running clock, adding days for long durations', () => {
    expect(formatClock(0)).toBe('0:00:00');
    expect(formatClock(MS_PER_HOUR + 2 * MS_PER_MINUTE + 5 * MS_PER_SECOND)).toBe('1:02:05');
    expect(formatClock(3 * 24 * MS_PER_HOUR + MS_PER_HOUR + 2 * MS_PER_MINUTE + 5 * MS_PER_SECOND)).toBe(
      '3 d 01:02:05',
    );
  });
});

describe('calendar helpers', () => {
  it('adds calendar days across a daylight saving time change', () => {
    // Clocks move forward on 29 March 2026 in Helsinki, so that day has only 23 hours.
    const day = local(2026, 3, 29);
    expect(addDays(day, 1)).toBe(local(2026, 3, 30));
    expect(addDays(day, 1) - day).toBe(23 * MS_PER_HOUR);
  });

  it('finds the Monday that starts the week', () => {
    expect(startOfWeek(local(2026, 11, 1, 18, 30))).toBe(local(2026, 10, 26)); // Sunday
    expect(startOfWeek(local(2026, 10, 26, 0, 0))).toBe(local(2026, 10, 26)); // Monday
  });

  it('moves to the next year after December', () => {
    expect(startOfNextMonth(local(2026, 12, 31, 23, 59))).toBe(local(2027, 1, 1));
  });

  it('gives today until the current whole second as the default period', () => {
    expect(todaySoFar(local(2026, 10, 29, 14, 5, 3, 999))).toEqual({
      start: local(2026, 10, 29),
      end: local(2026, 10, 29, 14, 5, 3),
    });
  });

  it('lists the days of a range including both ends', () => {
    expect(listDays(local(2026, 10, 30, 15), local(2026, 11, 2))).toEqual([
      local(2026, 10, 30),
      local(2026, 10, 31),
      local(2026, 11, 1),
      local(2026, 11, 2),
    ]);
    expect(listDays(local(2026, 11, 2), local(2026, 11, 1))).toEqual([]);
  });
});

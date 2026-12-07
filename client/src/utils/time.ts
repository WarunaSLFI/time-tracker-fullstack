/**
 * Date and time helpers.
 *
 * All times in this application are LOCAL times. The server stores
 * timestamps as plain strings ("YYYY-MM-DD HH:mm:ss.SSS") without any
 * time zone information, so no conversion to or from UTC is ever done.
 * Internally, points in time are handled as milliseconds since the epoch.
 */
import type { Period } from '../types.ts';

export const MS_PER_SECOND = 1000;
export const MS_PER_MINUTE = 60 * MS_PER_SECOND;
export const MS_PER_HOUR = 60 * MS_PER_MINUTE;

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Pads a number with leading zeros. */
const pad = (value: number, length = 2) => String(value).padStart(length, '0');

/**
 * Matches "YYYY-MM-DD HH:mm", optionally followed by seconds and fractions.
 * Both a space and "T" are accepted as the date/time separator.
 */
const DATE_TIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Parses a local date-time string (server timestamp or datetime-local input value).
 * @returns Milliseconds since the epoch, or NaN if the text is not valid.
 */
export function parseLocalDateTime(text: string | null | undefined): number {
  const match = DATE_TIME_PATTERN.exec(String(text ?? '').trim());
  if (!match) {
    return NaN;
  }
  const [, year, month, day, hours, minutes, seconds = '0', fraction = '0'] = match;
  const date = new Date(
    Number(year), Number(month) - 1, Number(day),
    Number(hours), Number(minutes), Number(seconds), Number(fraction.padEnd(3, '0')),
  );
  return date.getTime();
}

/**
 * Parses a date input value ("YYYY-MM-DD") as local midnight.
 * @returns Milliseconds since the epoch, or NaN if not valid.
 */
export function parseLocalDate(text: string | null | undefined): number {
  const match = DATE_PATTERN.exec(String(text ?? '').trim());
  if (!match) {
    return NaN;
  }
  const [, year, month, day] = match;
  return new Date(Number(year), Number(month) - 1, Number(day)).getTime();
}

/** Formats a point in time in the server's timestamp format "YYYY-MM-DD HH:mm:ss.SSS". */
export function toServerTimestamp(time: number): string {
  const date = new Date(time);
  return `${toDateInputValue(time)} ${pad(date.getHours())}:${pad(date.getMinutes())}:`
    + `${pad(date.getSeconds())}.${pad(date.getMilliseconds(), 3)}`;
}

/** Formats a point in time as a value for <input type="date"> ("YYYY-MM-DD"). */
export function toDateInputValue(time: number): string {
  const date = new Date(time);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Formats a point in time as a value for <input type="datetime-local" step="1">. */
export function toDateTimeInputValue(time: number): string {
  const date = new Date(time);
  return `${toDateInputValue(time)}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

/** Formats a point in time for display, e.g. "2026-10-29 14:05:03". */
export function formatDateTime(time: number): string {
  const date = new Date(time);
  return `${toDateInputValue(time)} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

/** Formats a day for display, e.g. "Thu 29 Oct". */
export function formatDayLabel(time: number): string {
  const date = new Date(time);
  return `${WEEKDAY_NAMES[date.getDay()]} ${date.getDate()} ${MONTH_NAMES[date.getMonth()]}`;
}

/** Formats a day for compact chart labels, e.g. "29 Oct". */
export function formatShortDay(time: number): string {
  const date = new Date(time);
  return `${date.getDate()} ${MONTH_NAMES[date.getMonth()]}`;
}

/**
 * Formats a duration in a human-readable way, e.g. "3 h 05 min 07 s".
 * @param duration Duration in milliseconds.
 */
export function formatDuration(duration: number): string {
  const totalSeconds = Math.max(0, Math.floor(duration / MS_PER_SECOND));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours} h ${pad(minutes)} min ${pad(seconds)} s`;
  }
  if (minutes > 0) {
    return `${minutes} min ${pad(seconds)} s`;
  }
  return `${seconds} s`;
}

/**
 * Formats a duration compactly for chart labels, e.g. "1.5 h", "25 min", or "40 s".
 * @param duration Duration in milliseconds.
 */
export function formatShortDuration(duration: number): string {
  const totalSeconds = Math.max(0, Math.floor(duration / MS_PER_SECOND));
  if (duration >= MS_PER_HOUR) {
    return `${(duration / MS_PER_HOUR).toFixed(1)} h`;
  }
  if (totalSeconds >= 60) {
    return `${Math.floor(totalSeconds / 60)} min`;
  }
  return `${totalSeconds} s`;
}

/** Formats a duration as a running clock, e.g. "1:02:05", or "3 d 01:02:05" for durations of a day or more. */
export function formatClock(duration: number): string {
  const totalSeconds = Math.max(0, Math.floor(duration / MS_PER_SECOND));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (days > 0) {
    return `${days} d ${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${hours}:${pad(minutes)}:${pad(seconds)}`;
}

/** Returns the local midnight that starts the day containing the given time. */
export function startOfDay(time: number): number {
  const date = new Date(time);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/**
 * Adds whole calendar days to a time. Uses the Date API instead of
 * fixed 24-hour steps so that daylight saving time changes are handled correctly.
 */
export function addDays(time: number, days: number): number {
  const date = new Date(time);
  date.setDate(date.getDate() + days);
  return date.getTime();
}

/** Returns the local midnight that starts the month containing the given time. */
export function startOfMonth(time: number): number {
  const date = new Date(time);
  return new Date(date.getFullYear(), date.getMonth(), 1).getTime();
}

/** Returns the local midnight that starts the next month after the given time. */
export function startOfNextMonth(time: number): number {
  const date = new Date(time);
  return new Date(date.getFullYear(), date.getMonth() + 1, 1).getTime();
}

/** Returns the local midnight that starts the week (Monday) containing the given time. */
export function startOfWeek(time: number): number {
  const dayStart = startOfDay(time);
  const weekday = new Date(dayStart).getDay(); // 0 = Sunday
  const daysSinceMonday = (weekday + 6) % 7;
  return addDays(dayStart, -daysSinceMonday);
}

/**
 * Returns the period covering the last seven days including today,
 * i.e. from midnight six days ago until the next midnight.
 */
export function lastSevenDays(now = Date.now()): Period {
  const tomorrow = addDays(startOfDay(now), 1);
  return { start: addDays(tomorrow, -7), end: tomorrow };
}

/**
 * Returns the period from the beginning of the current day until the current
 * moment (rounded down to whole seconds). This is the default period of the
 * summaries and the intervals view.
 */
export function todaySoFar(now = Date.now()): Period {
  const end = Math.floor(now / MS_PER_SECOND) * MS_PER_SECOND;
  return { start: startOfDay(end), end };
}

/** Lists the starts of all days from the first day to the last day (both inclusive). */
export function listDays(firstDay: number, lastDay: number): number[] {
  const days: number[] = [];
  for (let day = startOfDay(firstDay); day <= lastDay; day = addDays(day, 1)) {
    days.push(day);
  }
  return days;
}

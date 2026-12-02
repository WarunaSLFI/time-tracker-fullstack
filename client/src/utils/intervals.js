/**
 * Helpers for turning timestamps into activity intervals and for
 * calculating active times from those intervals.
 *
 * An activity interval is represented as
 *   { start, end, startId, endId }
 * where start and end are milliseconds since the epoch (local time) and
 * startId/endId are the ids of the corresponding timestamps on the server.
 * For an ongoing interval (the task is currently active), end and endId are null.
 */
import { TIMESTAMP_TYPE } from '../config.js';
import { parseLocalDateTime } from './time.js';

/**
 * Builds the activity intervals of a single task from its timestamps.
 *
 * Timestamps are processed in chronological order. Each activation is paired
 * with the next deactivation. Redundant timestamps (an activation while the
 * task is already active, or a deactivation while it is not active) are ignored.
 * When a deactivation and an activation have the same time, the deactivation
 * is processed first, so that two touching intervals (one ending exactly when
 * the next one starts) stay separate regardless of the order they were saved in.
 *
 * @param {{ id: number, timestamp: string, type: number }[]} timestamps
 * @returns {{ start: number, end: number|null, startId: number, endId: number|null }[]}
 *          Intervals sorted by their start time.
 */
export function buildIntervals(timestamps) {
  const sorted = timestamps
    .map((item) => ({ ...item, time: parseLocalDateTime(item.timestamp) }))
    .filter((item) => !Number.isNaN(item.time))
    .sort((a, b) => a.time - b.time || Number(b.type) - Number(a.type) || a.id - b.id);

  const intervals = [];
  let openStart = null;
  for (const item of sorted) {
    const type = Number(item.type);
    if (type === TIMESTAMP_TYPE.START) {
      if (!openStart) {
        openStart = item;
      }
    } else if (type === TIMESTAMP_TYPE.END && openStart) {
      intervals.push({ start: openStart.time, end: item.time, startId: openStart.id, endId: item.id });
      openStart = null;
    }
  }
  if (openStart) {
    intervals.push({ start: openStart.time, end: null, startId: openStart.id, endId: null });
  }
  return intervals;
}

/**
 * Groups timestamps by task and builds the intervals for each task.
 * @returns {Map<number, ReturnType<typeof buildIntervals>>}
 */
export function buildIntervalsByTask(timestamps) {
  const timestampsByTask = new Map();
  for (const item of timestamps) {
    const taskId = Number(item.task);
    if (!timestampsByTask.has(taskId)) {
      timestampsByTask.set(taskId, []);
    }
    timestampsByTask.get(taskId).push(item);
  }
  const intervalsByTask = new Map();
  for (const [taskId, taskTimestamps] of timestampsByTask) {
    intervalsByTask.set(taskId, buildIntervals(taskTimestamps));
  }
  return intervalsByTask;
}

/** Returns the end of an interval, treating an ongoing interval as ending now. */
export const effectiveEnd = (interval, now) => interval.end ?? now;

/** Tells whether the last interval of a task is still ongoing, i.e. the task is active. */
export function isOngoing(intervals) {
  return intervals.length > 0 && intervals[intervals.length - 1].end === null;
}

/**
 * Clips an interval to a period.
 * @returns {{ start: number, end: number }|null} The overlapping part, or null if there is none.
 */
export function clipInterval(interval, periodStart, periodEnd, now) {
  const start = Math.max(interval.start, periodStart);
  const end = Math.min(effectiveEnd(interval, now), periodEnd);
  return end > start ? { start, end } : null;
}

/** Lists the intervals that overlap the given period, in chronological order. */
export function intervalsInPeriod(intervals, periodStart, periodEnd, now) {
  return intervals.filter((interval) =>
    interval.start < periodEnd && effectiveEnd(interval, now) > periodStart,
  );
}

/**
 * Calculates the active time of a task over a period: the sum of the
 * durations of the parts of its intervals that overlap the period.
 */
export function activeTimeInPeriod(intervals, periodStart, periodEnd, now) {
  let total = 0;
  for (const interval of intervals) {
    const clipped = clipInterval(interval, periodStart, periodEnd, now);
    if (clipped) {
      total += clipped.end - clipped.start;
    }
  }
  return total;
}

/**
 * Calculates the length of the union of several intervals within a period.
 * This is used for tags: when the activity intervals of different tasks
 * overlap, the overlapping time is counted only once.
 */
export function mergedActiveTimeInPeriod(intervals, periodStart, periodEnd, now) {
  const clipped = intervals
    .map((interval) => clipInterval(interval, periodStart, periodEnd, now))
    .filter(Boolean)
    .sort((a, b) => a.start - b.start);

  let total = 0;
  let current = null;
  for (const part of clipped) {
    if (current && part.start <= current.end) {
      current.end = Math.max(current.end, part.end);
    } else {
      if (current) {
        total += current.end - current.start;
      }
      current = { ...part };
    }
  }
  if (current) {
    total += current.end - current.start;
  }
  return total;
}

/**
 * Finds the pairs of intervals that overlap each other.
 * Intervals that merely touch (one ends exactly when the other starts) do not overlap.
 * @param {{ start: number, end: number }[]} intervals Intervals with numeric start and end.
 * @returns {Map<number, number[]>} For each index, the indexes of the intervals it overlaps.
 */
export function findOverlaps(intervals) {
  const overlaps = new Map();
  for (let i = 0; i < intervals.length; i++) {
    for (let j = i + 1; j < intervals.length; j++) {
      const a = intervals[i];
      const b = intervals[j];
      if (a.start < b.end && b.start < a.end) {
        if (!overlaps.has(i)) overlaps.set(i, []);
        if (!overlaps.has(j)) overlaps.set(j, []);
        overlaps.get(i).push(j);
        overlaps.get(j).push(i);
      }
    }
  }
  return overlaps;
}

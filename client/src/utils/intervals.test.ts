import { describe, expect, it } from 'vitest';
import type { ApiTimestamp, Interval, TimestampType } from '../types.ts';
import {
  activeTimeInPeriod,
  buildIntervals,
  buildIntervalsByTask,
  clipInterval,
  findOverlaps,
  intervalsInPeriod,
  isOngoing,
  mergedActiveTimeInPeriod,
} from './intervals.ts';
import { MS_PER_HOUR, parseLocalDateTime } from './time.ts';

const START: TimestampType = 0;
const STOP: TimestampType = 1;

const stamp = (id: number, timestamp: string, type: TimestampType, task = 1): ApiTimestamp => ({
  id,
  timestamp,
  task,
  type,
});

const at = (text: string) => parseLocalDateTime(text);

/** A finished interval between two local times. */
const interval = (start: string, end: string): Interval => ({ start: at(start), end: at(end), startId: 0, endId: 0 });

describe('buildIntervals', () => {
  it('pairs each start with the next stop, in chronological order', () => {
    const intervals = buildIntervals([
      stamp(3, '2026-10-29 12:00:00.000', START),
      stamp(1, '2026-10-29 08:00:00.000', START),
      stamp(4, '2026-10-29 13:30:00.000', STOP),
      stamp(2, '2026-10-29 09:15:00.000', STOP),
    ]);
    expect(intervals).toEqual([
      { start: at('2026-10-29 08:00'), end: at('2026-10-29 09:15'), startId: 1, endId: 2 },
      { start: at('2026-10-29 12:00'), end: at('2026-10-29 13:30'), startId: 3, endId: 4 },
    ]);
  });

  it('leaves the last interval open when the task has not been stopped', () => {
    const intervals = buildIntervals([
      stamp(1, '2026-10-29 08:00:00.000', START),
      stamp(2, '2026-10-29 09:00:00.000', STOP),
      stamp(3, '2026-10-29 10:00:00.000', START),
    ]);
    expect(intervals[1]).toEqual({ start: at('2026-10-29 10:00'), end: null, startId: 3, endId: null });
    expect(isOngoing(intervals)).toBe(true);
    expect(isOngoing(intervals.slice(0, 1))).toBe(false);
    expect(isOngoing([])).toBe(false);
  });

  it('ignores a start while active, a stop while inactive and invalid timestamps', () => {
    const intervals = buildIntervals([
      stamp(1, '2026-10-29 07:00:00.000', STOP),
      stamp(2, '2026-10-29 08:00:00.000', START),
      stamp(3, '2026-10-29 08:30:00.000', START),
      stamp(4, 'not a time', STOP),
      stamp(5, '2026-10-29 09:00:00.000', STOP),
      stamp(6, '2026-10-29 09:30:00.000', STOP),
    ]);
    expect(intervals).toEqual([{ start: at('2026-10-29 08:00'), end: at('2026-10-29 09:00'), startId: 2, endId: 5 }]);
  });

  it('keeps touching intervals separate even when the start was saved before the stop', () => {
    const intervals = buildIntervals([
      stamp(1, '2026-10-29 08:00:00.000', START),
      stamp(2, '2026-10-29 09:00:00.000', START),
      stamp(3, '2026-10-29 09:00:00.000', STOP),
      stamp(4, '2026-10-29 10:00:00.000', STOP),
    ]);
    expect(intervals.map(({ startId, endId }) => [startId, endId])).toEqual([
      [1, 3],
      [2, 4],
    ]);
  });
});

describe('buildIntervalsByTask', () => {
  it('builds the intervals of each task separately', () => {
    const byTask = buildIntervalsByTask([
      stamp(1, '2026-10-29 08:00:00.000', START, 1),
      stamp(2, '2026-10-29 08:30:00.000', START, 2),
      stamp(3, '2026-10-29 09:00:00.000', STOP, 1),
    ]);
    expect([...byTask.keys()]).toEqual([1, 2]);
    expect(byTask.get(1)).toHaveLength(1);
    expect(isOngoing(byTask.get(2) ?? [])).toBe(true);
  });
});

describe('active time', () => {
  const now = at('2026-10-30 10:00');

  it('splits an interval that spans midnight between the two days', () => {
    const lateEvening = [interval('2026-10-29 22:30', '2026-10-30 01:15')];
    expect(activeTimeInPeriod(lateEvening, at('2026-10-29 00:00'), at('2026-10-30 00:00'), now)).toBe(1.5 * MS_PER_HOUR);
    expect(activeTimeInPeriod(lateEvening, at('2026-10-30 00:00'), at('2026-10-31 00:00'), now)).toBe(
      1.25 * MS_PER_HOUR,
    );
  });

  it('counts an ongoing interval up to the current moment', () => {
    const ongoing: Interval = { start: at('2026-10-30 08:00'), end: null, startId: 1, endId: null };
    expect(activeTimeInPeriod([ongoing], at('2026-10-30 00:00'), at('2026-10-31 00:00'), now)).toBe(2 * MS_PER_HOUR);
    expect(clipInterval(ongoing, at('2026-10-30 00:00'), at('2026-10-31 00:00'), now)).toEqual({
      start: at('2026-10-30 08:00'),
      end: now,
    });
  });

  it('lists only the intervals that overlap the period, not ones that just touch it', () => {
    const intervals = [
      interval('2026-10-29 06:00', '2026-10-29 08:00'),
      interval('2026-10-29 07:30', '2026-10-29 09:00'),
      interval('2026-10-29 12:00', '2026-10-29 13:00'),
    ];
    const listed = intervalsInPeriod(intervals, at('2026-10-29 08:00'), at('2026-10-29 12:00'), now);
    expect(listed).toEqual([intervals[1]]);
    expect(clipInterval(intervals[0], at('2026-10-29 08:00'), at('2026-10-29 12:00'), now)).toBeNull();
  });

  it('counts time when several tasks were active at once only once for a tag', () => {
    const intervals = [
      interval('2026-10-29 08:00', '2026-10-29 10:00'),
      interval('2026-10-29 09:00', '2026-10-29 11:00'),
      interval('2026-10-29 09:30', '2026-10-29 09:45'),
      interval('2026-10-29 13:00', '2026-10-29 14:00'),
    ];
    const dayStart = at('2026-10-29 00:00');
    const dayEnd = at('2026-10-30 00:00');
    expect(mergedActiveTimeInPeriod(intervals, dayStart, dayEnd, now)).toBe(4 * MS_PER_HOUR);
    expect(activeTimeInPeriod(intervals, dayStart, dayEnd, now)).toBe(5.25 * MS_PER_HOUR);
  });
});

describe('findOverlaps', () => {
  it('reports every overlapping pair in both directions, but not intervals that only touch', () => {
    const overlaps = findOverlaps([
      { start: 0, end: 10 },
      { start: 10, end: 20 },
      { start: 5, end: 15 },
      { start: 30, end: 40 },
    ]);
    expect(overlaps).toEqual(
      new Map([
        [0, [2]],
        [1, [2]],
        [2, [0, 1]],
      ]),
    );
  });
});

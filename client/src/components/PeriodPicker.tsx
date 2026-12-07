/**
 * Lets the user specify a time period with start and end date-time fields
 * or with quick preset buttons (today, last 7 days, etc.).
 * The parent is notified only when the entered period is valid.
 */
import { useId, useMemo, useState } from 'react';
import { useData } from '../context/DataContext.ts';
import type { Period } from '../types.ts';
import {
  addDays,
  lastSevenDays,
  parseLocalDateTime,
  startOfDay,
  startOfMonth,
  startOfNextMonth,
  startOfWeek,
  toDateTimeInputValue,
  todaySoFar,
} from '../utils/time.ts';

/** Returns the current time in milliseconds (used when a preset is applied). */
const currentTime = () => Date.now();

/** A quick period button. */
interface Preset {
  label: string;
  getPeriod: (now: number, earliestTime: number | null) => Period;
}

/**
 * Preset periods. Each returns { start, end } in milliseconds.
 * "Today" is the default period: from the beginning of the day until now.
 * "All time" starts from the day of the earliest recorded activity.
 */
const PRESETS: Preset[] = [
  { label: 'Today', getPeriod: (now) => todaySoFar(now) },
  { label: 'Yesterday', getPeriod: (now) => ({ start: addDays(startOfDay(now), -1), end: startOfDay(now) }) },
  { label: 'This week', getPeriod: (now) => ({ start: startOfWeek(now), end: addDays(startOfWeek(now), 7) }) },
  { label: 'Last 7 days', getPeriod: (now) => lastSevenDays(now) },
  { label: 'This month', getPeriod: (now) => ({ start: startOfMonth(now), end: startOfNextMonth(now) }) },
  {
    label: 'All time',
    getPeriod: (now, earliestTime) => ({
      start: startOfDay(Math.min(earliestTime ?? now, now)),
      end: addDays(startOfDay(now), 1),
    }),
  },
];

/** Returns an error message for the entered period, or null if it is valid. */
function validatePeriod(start: number, end: number): string | null {
  if (Number.isNaN(start)) {
    return 'Enter a valid start date and time.';
  }
  if (Number.isNaN(end)) {
    return 'Enter a valid end date and time.';
  }
  if (end <= start) {
    return 'The end of the period must be after its start.';
  }
  return null;
}

interface PeriodPickerProps {
  /** The currently applied period. */
  period: Period;
  onChange: (period: Period) => void;
  /** Title of the period fields. */
  legend?: string;
  disabled?: boolean;
}

export function PeriodPicker({ period, onChange, legend = 'Time period', disabled = false }: PeriodPickerProps) {
  const { tasks, getIntervals } = useData();
  const [startText, setStartText] = useState(() => toDateTimeInputValue(period.start));
  const [endText, setEndText] = useState(() => toDateTimeInputValue(period.end));
  const startId = useId();
  const endId = useId();
  const errorId = useId();

  /** Start time of the earliest recorded activity, used by the "All time" preset. */
  const earliestTime = useMemo(() => {
    const starts = tasks.flatMap((task) => getIntervals(task.id).map((interval) => interval.start));
    return starts.length > 0 ? Math.min(...starts) : null;
  }, [tasks, getIntervals]);

  const error = validatePeriod(parseLocalDateTime(startText), parseLocalDateTime(endText));

  /** Updates the fields and notifies the parent if the new period is valid. */
  const applyTexts = (newStartText: string, newEndText: string) => {
    setStartText(newStartText);
    setEndText(newEndText);
    const start = parseLocalDateTime(newStartText);
    const end = parseLocalDateTime(newEndText);
    if (!validatePeriod(start, end)) {
      onChange({ start, end });
    }
  };

  const applyPreset = (preset: Preset) => {
    const { start, end } = preset.getPeriod(currentTime(), earliestTime);
    applyTexts(toDateTimeInputValue(start), toDateTimeInputValue(end));
  };

  return (
    <fieldset className="panel period-picker" disabled={disabled}>
      <legend className="panel-title">{legend}</legend>
      <div className="period-inputs">
        <div className="field">
          <label htmlFor={startId} className="field-label">
            Start
          </label>
          <input
            id={startId}
            type="datetime-local"
            step="1"
            className="input"
            value={startText}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={error ? errorId : undefined}
            onChange={(event) => applyTexts(event.target.value, endText)}
          />
        </div>
        <div className="field">
          <label htmlFor={endId} className="field-label">
            End
          </label>
          <input
            id={endId}
            type="datetime-local"
            step="1"
            className="input"
            value={endText}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={error ? errorId : undefined}
            onChange={(event) => applyTexts(startText, event.target.value)}
          />
        </div>
      </div>
      <div className="button-row" role="group" aria-label="Quick periods">
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            className="button button-small button-secondary"
            onClick={() => applyPreset(preset)}
          >
            {preset.label}
          </button>
        ))}
      </div>
      {error && (
        <p id={errorId} className="field-error" role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
}

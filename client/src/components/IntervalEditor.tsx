/**
 * Editor for the activity intervals of one task.
 *
 * The user can change the start and end times of the listed intervals,
 * remove intervals, and add new ones. Nothing is sent to the server before
 * the user saves. Problematic intervals (invalid times, an end before the
 * start, times in the future, or overlaps with other intervals of the same
 * task) are highlighted, and saving is not possible while there are problems.
 */
import { useId, useState } from 'react';
import { useAnnouncer } from '../context/AnnouncerContext.ts';
import { useData } from '../context/DataContext.ts';
import type { Interval, IntervalChanges, Period, Task } from '../types.ts';
import { findOverlaps } from '../utils/intervals.ts';
import { formatDateTime, MS_PER_HOUR, parseLocalDateTime, toDateTimeInputValue } from '../utils/time.ts';

/** Fields shared by all the editable rows. The times are datetime-local input values. */
interface RowFields {
  key: string;
  isOngoing: boolean;
  initialStartText: string;
  initialEndText: string;
  startText: string;
  endText: string;
}

/** A row for an interval that already exists on the server. */
interface ExistingRow extends RowFields {
  isNew: false;
  startId: number;
  endId: number | null;
}

/** A row for an interval added in the editor. */
interface NewRow extends RowFields {
  isNew: true;
  startId: null;
  endId: null;
}

type EditableRow = ExistingRow | NewRow;

/** Creates an editable row from an existing interval. */
function toRow(interval: Interval): ExistingRow {
  const startText = toDateTimeInputValue(interval.start);
  const endText = interval.end === null ? '' : toDateTimeInputValue(interval.end);
  return {
    key: `existing-${interval.startId}`,
    isNew: false,
    isOngoing: interval.end === null,
    startId: interval.startId,
    endId: interval.endId,
    initialStartText: startText,
    initialEndText: endText,
    startText,
    endText,
  };
}

/**
 * Validates the rows and finds overlaps between them and the other (not listed) intervals of the task.
 * @returns Problem descriptions for each row key.
 */
function findProblems(rows: EditableRow[], otherIntervals: readonly Interval[], now: number): Map<string, string[]> {
  const problems = new Map<string, string[]>(rows.map((row) => [row.key, []]));
  const checkable: { key: string | null; start: number; end: number }[] = [];

  rows.forEach((row) => {
    const rowProblems = problems.get(row.key) ?? [];
    const start = parseLocalDateTime(row.startText);
    const end = row.isOngoing ? now : parseLocalDateTime(row.endText);
    if (Number.isNaN(start)) {
      rowProblems.push('The start time is missing or invalid.');
    }
    if (Number.isNaN(end)) {
      rowProblems.push('The end time is missing or invalid.');
    }
    if (Number.isNaN(start) || Number.isNaN(end)) {
      return;
    }
    if (start > now || (!row.isOngoing && end > now)) {
      rowProblems.push('An interval cannot be in the future.');
    }
    if (end <= start) {
      rowProblems.push('The end must be after the start.');
    }
    checkable.push({ key: row.key, start, end });
  });

  // Overlap check against the other rows and the intervals outside the shown period.
  const others = otherIntervals.map((interval) => ({
    key: null,
    start: interval.start,
    end: interval.end ?? now,
  }));
  const all = [...checkable, ...others];
  const rowNumbers = new Map(rows.map((row, index) => [row.key, index + 1]));
  for (const [index, overlappingIndexes] of findOverlaps(all)) {
    const item = all[index];
    if (item.key === null) {
      continue;
    }
    for (const otherIndex of overlappingIndexes) {
      const other = all[otherIndex];
      problems.get(item.key)?.push(
        other.key === null
          ? `Overlaps with an interval outside the shown period (${formatDateTime(other.start)} – ${formatDateTime(other.end)}).`
          : `Overlaps with interval ${rowNumbers.get(other.key)}.`,
      );
    }
  }
  return problems;
}

interface IntervalRowProps {
  row: EditableRow;
  number: number;
  problems: string[];
  onChange: (row: EditableRow) => void;
  onRemove: () => void;
}

/** One editable interval row. */
function IntervalRow({ row, number, problems, onChange, onRemove }: IntervalRowProps) {
  const startId = useId();
  const endId = useId();
  const problemsId = useId();
  const hasProblems = problems.length > 0;
  const describedBy = hasProblems ? problemsId : undefined;

  return (
    <li className={`interval-row${hasProblems ? ' has-problem' : ''}${row.isNew ? ' is-new' : ''}`}>
      <h3 className="interval-row-title">
        Interval {number}
        {row.isNew && <span className="badge">New</span>}
        {hasProblems && <span className="badge badge-problem">Problem</span>}
      </h3>
      <div className="interval-row-fields">
        <div className="field">
          <label htmlFor={startId} className="field-label">
            Start <span className="visually-hidden">of interval {number}</span>
          </label>
          <input
            id={startId}
            type="datetime-local"
            step="1"
            className="input"
            value={row.startText}
            aria-invalid={hasProblems ? 'true' : undefined}
            aria-describedby={describedBy}
            onChange={(event) => onChange({ ...row, startText: event.target.value })}
          />
        </div>
        <div className="field">
          {row.isOngoing ? (
            <>
              <span className="field-label">End</span>
              <p className="ongoing-text">Ongoing (the task is active)</p>
            </>
          ) : (
            <>
              <label htmlFor={endId} className="field-label">
                End <span className="visually-hidden">of interval {number}</span>
              </label>
              <input
                id={endId}
                type="datetime-local"
                step="1"
                className="input"
                value={row.endText}
                aria-invalid={hasProblems ? 'true' : undefined}
                aria-describedby={describedBy}
                onChange={(event) => onChange({ ...row, endText: event.target.value })}
              />
            </>
          )}
        </div>
        <button type="button" className="button button-danger" onClick={onRemove}>
          Remove<span className="visually-hidden"> interval {number}</span>
        </button>
      </div>
      {hasProblems && (
        <ul id={problemsId} className="problem-list">
          {problems.map((problem) => (
            <li key={problem}>
              <span aria-hidden="true">⚠ </span>
              {problem}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

interface IntervalEditorProps {
  task: Task;
  /** Intervals shown in the list (within the period). */
  listedIntervals: Interval[];
  /** All the intervals of the task. */
  allIntervals: readonly Interval[];
  period: Period;
  now: number;
  /** Called after saving or cancelling. */
  onClose: () => void;
}

export function IntervalEditor({ task, listedIntervals, allIntervals, period, now, onClose }: IntervalEditorProps) {
  const { saveIntervalChanges } = useData();
  const announce = useAnnouncer();
  const [rows, setRows] = useState<EditableRow[]>(() => listedIntervals.map(toRow));
  const [removed, setRemoved] = useState<IntervalChanges['removed']>([]);
  const [busy, setBusy] = useState(false);
  const [newRowCount, setNewRowCount] = useState(0);
  // The intervals being edited are fixed when the editor opens, even if the
  // listed intervals change later (e.g. an ongoing interval growing with time).
  const [editedStartIds] = useState(() => new Set(listedIntervals.map((interval) => interval.startId)));

  const otherIntervals = allIntervals.filter((interval) => !editedStartIds.has(interval.startId));
  const problems = findProblems(rows, otherIntervals, now);
  const problemsOf = (row: EditableRow) => problems.get(row.key) ?? [];
  const problemCount = rows.filter((row) => problemsOf(row).length > 0).length;

  const changedRows = rows.filter((row): row is ExistingRow =>
    !row.isNew && (row.startText !== row.initialStartText || row.endText !== row.initialEndText));
  const newRows = rows.filter((row): row is NewRow => row.isNew);
  const hasChanges = removed.length > 0 || changedRows.length > 0 || newRows.length > 0;

  const updateRow = (updatedRow: EditableRow) => {
    setRows((previous) => previous.map((row) => (row.key === updatedRow.key ? updatedRow : row)));
  };

  const removeRow = (row: EditableRow, number: number) => {
    setRows((previous) => previous.filter((item) => item.key !== row.key));
    if (!row.isNew) {
      const removedInterval = { startId: row.startId, endId: row.endId };
      setRemoved((previous) => [...previous, removedInterval]);
    }
    announce(`Interval ${number} removed from the list. Save to apply the change.`);
  };

  /** Adds a new one-hour interval ending at the end of the period (or now, if earlier). */
  const addRow = () => {
    const end = Math.min(period.end, now);
    const start = Math.max(end - MS_PER_HOUR, period.start);
    setRows((previous) => [
      ...previous,
      {
        key: `new-${newRowCount}`,
        isNew: true,
        isOngoing: false,
        startId: null,
        endId: null,
        initialStartText: '',
        initialEndText: '',
        startText: toDateTimeInputValue(start),
        endText: toDateTimeInputValue(end),
      },
    ]);
    setNewRowCount((count) => count + 1);
    announce(`Interval ${rows.length + 1} added. Set its start and end times, then save.`);
  };

  const handleSave = async () => {
    setBusy(true);
    const succeeded = await saveIntervalChanges(task.id, {
      removed,
      changed: changedRows.map((row) => ({
        startId: row.startId,
        endId: row.endId,
        start: row.startText !== row.initialStartText ? parseLocalDateTime(row.startText) : undefined,
        end: row.endText !== row.initialEndText ? parseLocalDateTime(row.endText) : undefined,
      })),
      added: newRows.map((row) => ({
        start: parseLocalDateTime(row.startText),
        end: parseLocalDateTime(row.endText),
      })),
    });
    setBusy(false);
    if (succeeded) {
      announce('The activity intervals were saved.');
      onClose();
    }
  };

  return (
    <section className="panel interval-editor" aria-labelledby="interval-editor-heading">
      <h2 id="interval-editor-heading" className="panel-title">
        Editing intervals of “{task.name}”
      </h2>
      <p className="hint">
        Change the times, remove intervals, or add new ones. The changes are sent to the server when you press
        Save.
      </p>

      {rows.length === 0 ? (
        <p className="empty-message">No intervals in the list.</p>
      ) : (
        <ol className="interval-rows">
          {rows.map((row, index) => (
            <IntervalRow
              key={row.key}
              row={row}
              number={index + 1}
              problems={problemsOf(row)}
              onChange={updateRow}
              onRemove={() => removeRow(row, index + 1)}
            />
          ))}
        </ol>
      )}

      <div className="button-row">
        <button type="button" className="button button-secondary" onClick={addRow}>
          Add interval
        </button>
      </div>

      {problemCount > 0 && (
        <p className="field-error" role="status">
          {problemCount === 1 ? '1 interval has' : `${problemCount} intervals have`} problems (highlighted above).
          Fix them before saving.
        </p>
      )}

      <div className="button-row editor-actions">
        <button
          type="button"
          className="button button-primary"
          disabled={busy || problemCount > 0 || !hasChanges}
          onClick={handleSave}
        >
          Save changes
        </button>
        <button type="button" className="button button-secondary" disabled={busy} onClick={onClose}>
          Cancel
        </button>
      </div>
    </section>
  );
}

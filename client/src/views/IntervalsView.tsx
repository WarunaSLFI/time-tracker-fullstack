/**
 * Intervals view: lists the activity intervals of a selected task over a
 * chosen time period in chronological order, and lets the user edit them.
 */
import { useRef, useState } from 'react';
import { DataGate } from '../components/DataGate.tsx';
import { IntervalEditor } from '../components/IntervalEditor.tsx';
import { PeriodPicker } from '../components/PeriodPicker.tsx';
import { TaskSelect } from '../components/TaskSelect.tsx';
import { useData } from '../context/DataContext.ts';
import { useDocumentTitle } from '../hooks/useDocumentTitle.ts';
import { useNow } from '../hooks/useNow.ts';
import { useSelectedTask } from '../hooks/useSelectedTask.ts';
import type { Interval, Period } from '../types.ts';
import { intervalsInPeriod } from '../utils/intervals.ts';
import { formatDateTime, formatDuration, todaySoFar } from '../utils/time.ts';

interface IntervalTableProps {
  intervals: Interval[];
  period: Period;
  now: number;
}

/** Read-only table of activity intervals. */
function IntervalTable({ intervals, period, now }: IntervalTableProps) {
  return (
    <table className="data-table responsive-table interval-table">
      <thead>
        <tr>
          <th scope="col">#</th>
          <th scope="col">Start</th>
          <th scope="col">End</th>
          <th scope="col" className="numeric">
            Duration
          </th>
        </tr>
      </thead>
      <tbody>
        {intervals.map((interval, index) => {
          const end = interval.end ?? now;
          const extendsOutside = interval.start < period.start || end > period.end;
          return (
            <tr key={interval.startId}>
              <td data-label="#">{index + 1}</td>
              <td data-label="Start">{formatDateTime(interval.start)}</td>
              <td data-label="End">
                {interval.end === null ? <span className="status-badge status-active">Ongoing</span> : formatDateTime(interval.end)}
              </td>
              <td data-label="Duration" className="numeric">
                {formatDuration(end - interval.start)}
                {extendsOutside && <span className="table-subtext">partly outside the period</span>}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function IntervalsContent() {
  const { getIntervals } = useData();
  const now = useNow(1000);
  const [selectedTask, selectTask] = useSelectedTask();
  // By default, the period covers the current day from its beginning until now.
  const [period, setPeriod] = useState(() => todaySoFar());
  const [editing, setEditing] = useState(false);
  const editButtonRef = useRef<HTMLButtonElement>(null);

  if (!selectedTask) {
    return <p className="empty-message">There are no tasks yet. Add tasks in the Tasks view first.</p>;
  }

  const allIntervals = getIntervals(selectedTask.id);
  const listedIntervals = intervalsInPeriod(allIntervals, period.start, period.end, now);

  const closeEditor = () => {
    setEditing(false);
    // Return the focus to the Edit button after it has been rendered again.
    setTimeout(() => editButtonRef.current?.focus(), 0);
  };

  return (
    <>
      <div className="controls-grid">
        <div className="panel">
          <TaskSelect selectedTask={selectedTask} onSelect={selectTask} disabled={editing} />
        </div>
        <PeriodPicker legend="Task details period" period={period} onChange={setPeriod} disabled={editing} />
      </div>

      {editing ? (
        <IntervalEditor
          task={selectedTask}
          listedIntervals={listedIntervals}
          allIntervals={allIntervals}
          period={period}
          now={now}
          onClose={closeEditor}
        />
      ) : (
        <section className="panel" aria-labelledby="interval-list-heading">
          <div className="section-heading-row">
            <h2 id="interval-list-heading" className="panel-title">
              Activity intervals of “{selectedTask.name}”
            </h2>
            <button
              ref={editButtonRef}
              type="button"
              className="button button-primary"
              onClick={() => setEditing(true)}
            >
              Edit intervals
            </button>
          </div>
          <p className="hint">
            {formatDateTime(period.start)} – {formatDateTime(period.end)} ·{' '}
            {listedIntervals.length === 1 ? '1 interval' : `${listedIntervals.length} intervals`}, oldest first
          </p>
          {listedIntervals.length === 0 ? (
            <p className="empty-message">The task had no activity during this period.</p>
          ) : (
            <IntervalTable intervals={listedIntervals} period={period} now={now} />
          )}
        </section>
      )}
    </>
  );
}

export function IntervalsView() {
  useDocumentTitle('Intervals');
  return (
    <>
      <h1>Activity intervals</h1>
      <p className="lead">
        Choose a task and a period to see when the task was active. You can also correct, add, and remove intervals.
      </p>
      <DataGate>
        <IntervalsContent />
      </DataGate>
    </>
  );
}

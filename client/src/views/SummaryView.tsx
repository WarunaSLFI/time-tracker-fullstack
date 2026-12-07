/**
 * Summary view: shows the active times of tasks and tags, each over its own
 * time period chosen by the user.
 *
 * - The active time of a task is the total length of the parts of its
 *   activity intervals that fall within the task observation period.
 * - The active time of a tag is calculated from the activity intervals of all
 *   the tasks having the tag, but time during which several of these tasks
 *   were active simultaneously is counted only once. The tag observation
 *   period is separate from the task observation period.
 *
 * By default, both periods cover the current day from its beginning until now.
 */
import { useState } from 'react';
import { DataGate } from '../components/DataGate.tsx';
import { PeriodPicker } from '../components/PeriodPicker.tsx';
import { useData } from '../context/DataContext.ts';
import { useDocumentTitle } from '../hooks/useDocumentTitle.ts';
import { useNow } from '../hooks/useNow.ts';
import type { Period } from '../types.ts';
import { activeTimeInPeriod, mergedActiveTimeInPeriod } from '../utils/intervals.ts';
import { formatDateTime, formatDuration, todaySoFar } from '../utils/time.ts';

/** Shows the applied period and tells when ongoing activity is counted up to the current moment. */
function PeriodNote({ period, now }: { period: Period; now: number }) {
  const { activeTaskIds } = useData();
  const periodIncludesNow = period.start <= now && now < period.end;
  return (
    <p className="status-message">
      Period: <strong>{formatDateTime(period.start)}</strong> – <strong>{formatDateTime(period.end)}</strong>
      {periodIncludesNow && activeTaskIds.size > 0 && (
        <> (activity of currently active tasks is counted up to this moment)</>
      )}
    </p>
  );
}

/** Lists the active time of each task that had activity during the task observation period. */
function TaskSummary({ now }: { now: number }) {
  const { tasks, tagsById, getIntervals } = useData();
  const [period, setPeriod] = useState(() => todaySoFar());

  // Tasks of interest, longest active time first.
  const taskRows = tasks
    .map((task) => ({
      task,
      activeTime: activeTimeInPeriod(getIntervals(task.id), period.start, period.end, now),
    }))
    .filter((row) => row.activeTime > 0)
    .sort((a, b) => b.activeTime - a.activeTime || a.task.name.localeCompare(b.task.name));
  const totalTaskTime = taskRows.reduce((sum, row) => sum + row.activeTime, 0);

  return (
    <section aria-labelledby="task-summary-heading">
      <h2 id="task-summary-heading">Active time by task</h2>
      <PeriodPicker legend="Task observation period" period={period} onChange={setPeriod} />
      <PeriodNote period={period} now={now} />
      <div className="panel">
        {taskRows.length === 0 ? (
          <p className="empty-message">No task had activity during this period.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Task</th>
                <th scope="col" className="numeric">
                  Active time
                </th>
              </tr>
            </thead>
            <tbody>
              {taskRows.map(({ task, activeTime }) => (
                <tr key={task.id}>
                  <th scope="row">
                    {task.name}
                    {task.tagIds.length > 0 && (
                      <span className="table-subtext">
                        {task.tagIds.map((id) => tagsById.get(id)?.name).filter(Boolean).join(', ')}
                      </span>
                    )}
                  </th>
                  <td className="numeric">{formatDuration(activeTime)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Total</th>
                <td className="numeric">{formatDuration(totalTaskTime)}</td>
              </tr>
            </tfoot>
          </table>
        )}
      </div>
    </section>
  );
}

/** Lists the active time of each tag associated with tasks that had activity during the tag observation period. */
function TagSummary({ now }: { now: number }) {
  const { tasks, tags, getIntervals } = useData();
  const [period, setPeriod] = useState(() => todaySoFar());

  const tasksWithActivity = tasks.filter(
    (task) => activeTimeInPeriod(getIntervals(task.id), period.start, period.end, now) > 0,
  );

  // Tags of interest, longest active time first.
  const tagRows = tags
    .map((tag) => {
      const tasksWithTag = tasksWithActivity.filter((task) => task.tagIds.includes(tag.id));
      const intervals = tasksWithTag.flatMap((task) => getIntervals(task.id));
      return {
        tag,
        taskCount: tasksWithTag.length,
        activeTime: mergedActiveTimeInPeriod(intervals, period.start, period.end, now),
      };
    })
    .filter((row) => row.taskCount > 0)
    .sort((a, b) => b.activeTime - a.activeTime || a.tag.name.localeCompare(b.tag.name));

  return (
    <section aria-labelledby="tag-summary-heading">
      <h2 id="tag-summary-heading">Active time by tag</h2>
      <PeriodPicker legend="Tag observation period" period={period} onChange={setPeriod} />
      <PeriodNote period={period} now={now} />
      <div className="panel">
        <p className="hint">
          When several tasks with the same tag were active at the same time, that time is counted only once.
        </p>
        {tagRows.length === 0 ? (
          <p className="empty-message">No tagged task had activity during this period.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Tag</th>
                <th scope="col" className="numeric">
                  Active time
                </th>
              </tr>
            </thead>
            <tbody>
              {tagRows.map(({ tag, taskCount, activeTime }) => (
                <tr key={tag.id}>
                  <th scope="row">
                    <span className="tag">{tag.name}</span>
                    <span className="table-subtext">
                      {taskCount === 1 ? '1 task with activity' : `${taskCount} tasks with activity`}
                    </span>
                  </th>
                  <td className="numeric">{formatDuration(activeTime)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}

function SummaryContent() {
  const now = useNow(1000);
  return (
    <div className="summary-grid">
      <TaskSummary now={now} />
      <TagSummary now={now} />
    </div>
  );
}

export function SummaryView() {
  useDocumentTitle('Summary');
  return (
    <>
      <h1>Summary</h1>
      <p className="lead">
        See how much time the tasks and tags were active. The task summary and the tag summary have their own
        periods.
      </p>
      <DataGate>
        <SummaryContent />
      </DataGate>
    </>
  );
}

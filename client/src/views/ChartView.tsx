/**
 * Chart view: shows a bar chart of the daily active times of a selected task
 * over a range of days chosen by the user.
 */
import { useId, useState } from 'react';
import { BarChart, type BarChartItem } from '../components/BarChart.tsx';
import { DataGate } from '../components/DataGate.tsx';
import { TaskSelect } from '../components/TaskSelect.tsx';
import { MAX_CHART_DAYS } from '../config.ts';
import { useData } from '../context/DataContext.ts';
import { useDocumentTitle } from '../hooks/useDocumentTitle.ts';
import { useNow } from '../hooks/useNow.ts';
import { useSelectedTask } from '../hooks/useSelectedTask.ts';
import { activeTimeInPeriod } from '../utils/intervals.ts';
import {
  addDays,
  formatDayLabel,
  formatDuration,
  formatShortDay,
  listDays,
  parseLocalDate,
  startOfDay,
  startOfMonth,
  startOfNextMonth,
  toDateInputValue,
} from '../utils/time.ts';

/** Returns the local midnight that starts the current day. */
const today = () => startOfDay(Date.now());

/** A quick day range button. */
interface DayRangePreset {
  label: string;
  getRange: (today: number) => { first: number; last: number };
}

/** Quick day ranges. Each returns the first and the last day (both inclusive) relative to today. */
const DAY_RANGE_PRESETS: DayRangePreset[] = [
  { label: 'Last 7 days', getRange: (today) => ({ first: addDays(today, -6), last: today }) },
  { label: 'Last 14 days', getRange: (today) => ({ first: addDays(today, -13), last: today }) },
  { label: 'Last 30 days', getRange: (today) => ({ first: addDays(today, -29), last: today }) },
  {
    label: 'This month',
    getRange: (today) => ({ first: startOfMonth(today), last: addDays(startOfNextMonth(today), -1) }),
  },
];

/** Returns an error message for the day range, or null if it is valid. */
function validateDayRange(first: number, last: number): string | null {
  if (Number.isNaN(first)) {
    return 'Enter a valid first day.';
  }
  if (Number.isNaN(last)) {
    return 'Enter a valid last day.';
  }
  if (last < first) {
    return 'The last day cannot be before the first day.';
  }
  if (listDays(first, last).length > MAX_CHART_DAYS) {
    return `The chart can show at most ${MAX_CHART_DAYS} days at a time.`;
  }
  return null;
}

function ChartContent() {
  const { getIntervals } = useData();
  const now = useNow(5000);
  const [selectedTask, selectTask] = useSelectedTask();
  const [firstDayText, setFirstDayText] = useState(() => toDateInputValue(addDays(today(), -6)));
  const [lastDayText, setLastDayText] = useState(() => toDateInputValue(today()));
  const firstDayId = useId();
  const lastDayId = useId();
  const errorId = useId();

  if (!selectedTask) {
    return <p className="empty-message">There are no tasks yet. Add tasks in the Tasks view first.</p>;
  }

  const firstDay = parseLocalDate(firstDayText);
  const lastDay = parseLocalDate(lastDayText);
  const error = validateDayRange(firstDay, lastDay);

  const applyPreset = (preset: DayRangePreset) => {
    const { first, last } = preset.getRange(today());
    setFirstDayText(toDateInputValue(first));
    setLastDayText(toDateInputValue(last));
  };

  const intervals = getIntervals(selectedTask.id);
  const chartData: BarChartItem[] = error
    ? []
    : listDays(firstDay, lastDay).map((day) => ({
      key: day,
      label: formatShortDay(day),
      fullLabel: formatDayLabel(day),
      value: activeTimeInPeriod(intervals, day, addDays(day, 1), now),
    }));
  const total = chartData.reduce((sum, item) => sum + item.value, 0);
  const activeDays = chartData.filter((item) => item.value > 0).length;
  const busiestDay = chartData.reduce<BarChartItem | null>(
    (best, item) => (item.value > (best?.value ?? 0) ? item : best),
    null,
  );

  const rangeText = error ? '' : `${formatDayLabel(firstDay)} – ${formatDayLabel(lastDay)}`;

  return (
    <>
      <div className="controls-grid">
        <div className="panel">
          <TaskSelect selectedTask={selectedTask} onSelect={selectTask} />
        </div>
        <fieldset className="panel">
          <legend className="panel-title">Days</legend>
          <div className="period-inputs">
            <div className="field">
              <label htmlFor={firstDayId} className="field-label">
                First day
              </label>
              <input
                id={firstDayId}
                type="date"
                className="input"
                value={firstDayText}
                aria-invalid={error ? 'true' : undefined}
                aria-describedby={error ? errorId : undefined}
                onChange={(event) => setFirstDayText(event.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor={lastDayId} className="field-label">
                Last day
              </label>
              <input
                id={lastDayId}
                type="date"
                className="input"
                value={lastDayText}
                aria-invalid={error ? 'true' : undefined}
                aria-describedby={error ? errorId : undefined}
                onChange={(event) => setLastDayText(event.target.value)}
              />
            </div>
          </div>
          <div className="button-row" role="group" aria-label="Quick day ranges">
            {DAY_RANGE_PRESETS.map((preset) => (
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
      </div>

      {!error && (
        <section className="panel" aria-labelledby="chart-heading">
          <h2 id="chart-heading" className="panel-title">
            Daily active time of “{selectedTask.name}”
          </h2>
          <p className="hint">{rangeText}</p>
          <dl className="stat-list">
            <div>
              <dt>Total</dt>
              <dd>{formatDuration(total)}</dd>
            </div>
            <div>
              <dt>Days with activity</dt>
              <dd>
                {activeDays} / {chartData.length}
              </dd>
            </div>
            <div>
              <dt>Daily average</dt>
              <dd>{formatDuration(total / chartData.length)}</dd>
            </div>
            <div>
              <dt>Busiest day</dt>
              <dd>{busiestDay ? `${busiestDay.fullLabel} (${formatDuration(busiestDay.value)})` : '–'}</dd>
            </div>
          </dl>
          <figure className="chart-figure">
            <BarChart
              data={chartData}
              title={`Daily active time of ${selectedTask.name}`}
              description={`Bar chart of the daily active time from ${rangeText}. Total ${formatDuration(total)}.`}
            />
            <figcaption className="hint">
              Each bar shows the active time of the task on one day, and the value is written next to the bar. On
              narrow screens and with many days, the bars are drawn horizontally, one row per day.
            </figcaption>
          </figure>
          <details className="chart-data">
            <summary>Show the chart data as a table</summary>
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Day</th>
                  <th scope="col" className="numeric">
                    Active time
                  </th>
                </tr>
              </thead>
              <tbody>
                {chartData.map((item) => (
                  <tr key={item.key}>
                    <th scope="row">{item.fullLabel}</th>
                    <td className="numeric">{formatDuration(item.value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </section>
      )}
    </>
  );
}

export function ChartView() {
  useDocumentTitle('Chart');
  return (
    <>
      <h1>Daily activity chart</h1>
      <p className="lead">Choose a task and a range of days to see its active time day by day.</p>
      <DataGate>
        <ChartContent />
      </DataGate>
    </>
  );
}

/**
 * A responsive bar chart drawn with SVG.
 * The chart is redrawn to match the width of its container, and the value of
 * every bar is always shown as text next to the bar:
 * - When there is enough room for each day, vertical bars are drawn with the
 *   values above them and the days below them.
 * - Otherwise (a narrow screen or many days), horizontal bars are drawn, one
 *   row per day, with the day on the left and the value after the bar.
 * The values are durations in milliseconds; the axis is shown in hours or in
 * minutes depending on the size of the values.
 */
import { useId } from 'react';
import { useElementWidth } from '../hooks/useElementWidth.ts';
import { formatDuration, formatShortDuration, MS_PER_HOUR, MS_PER_MINUTE } from '../utils/time.ts';

/** Layout of the vertical bar chart. */
const COLUMN_CHART_HEIGHT = 320;
const COLUMN_MARGIN = { top: 28, right: 12, bottom: 44, left: 60 };
/** Minimum width (in pixels) of one day in the vertical layout: room for the day and the value labels. */
const MIN_COLUMN_WIDTH = 56;

/** Layout of the horizontal bar chart. */
const ROW_HEIGHT = 28;
const ROW_MARGIN = { top: 8, right: 12, bottom: 52, left: 92 };
/** Width (in pixels) reserved for the value labels after the horizontal bars. */
const VALUE_LABEL_WIDTH = 124;

/** Chooses a "nice" axis step (1, 2, or 5 × 10^n) giving about five ticks. */
function niceStep(maxValue: number, targetTickCount = 5): number {
  const roughStep = maxValue / targetTickCount;
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const normalized = roughStep / magnitude;
  let factor = 10;
  if (normalized <= 1) {
    factor = 1;
  } else if (normalized <= 2) {
    factor = 2;
  } else if (normalized <= 5) {
    factor = 5;
  }
  return factor * magnitude;
}

/** Formats an axis tick value without floating point noise, e.g. 0.5 or 2. */
const formatTick = (value: number) => String(Number(value.toFixed(2)));

/** The value axis of the chart. */
interface Axis {
  /** Length of one axis unit in milliseconds. */
  unit: number;
  unitName: string;
  /** The largest value on the axis, in axis units. */
  axisMax: number;
  ticks: number[];
}

/** One bar of the chart. The value is a duration in milliseconds. */
export interface BarChartItem {
  key: string | number;
  label: string;
  fullLabel: string;
  value: number;
}

/** Properties shared by the two chart layouts. */
interface ChartLayoutProps {
  data: BarChartItem[];
  width: number;
  axis: Axis;
}

/**
 * Calculates the value axis: the unit (hours or minutes), the ticks, and the maximum.
 * @param maxValue The largest value in milliseconds.
 */
function calculateAxis(maxValue: number): Axis {
  const useHours = maxValue >= MS_PER_HOUR;
  const unit = useHours ? MS_PER_HOUR : MS_PER_MINUTE;
  const maxInUnits = Math.max(maxValue / unit, 1);
  const step = niceStep(maxInUnits);
  const tickCount = Math.ceil(maxInUnits / step - 1e-9);
  return {
    unit,
    unitName: useHours ? 'Hours' : 'Minutes',
    axisMax: tickCount * step,
    ticks: Array.from({ length: tickCount + 1 }, (_, index) => index * step),
  };
}

/** Vertical bars with the values above them and the days below them. */
function ColumnChart({ data, width, axis }: ChartLayoutProps) {
  const plotWidth = Math.max(width - COLUMN_MARGIN.left - COLUMN_MARGIN.right, 10);
  const plotHeight = COLUMN_CHART_HEIGHT - COLUMN_MARGIN.top - COLUMN_MARGIN.bottom;
  const plotBottom = COLUMN_MARGIN.top + plotHeight;
  const slotWidth = plotWidth / Math.max(data.length, 1);
  const barWidth = Math.max(Math.min(slotWidth * 0.7, 56), 1);

  /** Converts a value (in axis units) to a y coordinate. */
  const toY = (valueInUnits: number) => plotBottom - (valueInUnits / axis.axisMax) * plotHeight;

  return (
    <>
      {/* Horizontal grid lines with value axis labels */}
      {axis.ticks.map((tick) => (
        <g key={tick}>
          <line
            className="chart-grid-line"
            x1={COLUMN_MARGIN.left}
            x2={COLUMN_MARGIN.left + plotWidth}
            y1={toY(tick)}
            y2={toY(tick)}
          />
          <text className="chart-label" x={COLUMN_MARGIN.left - 8} y={toY(tick)} textAnchor="end" dominantBaseline="middle">
            {formatTick(tick)}
          </text>
        </g>
      ))}
      <text
        className="chart-label chart-axis-title"
        x={0}
        y={0}
        transform={`translate(16 ${COLUMN_MARGIN.top + plotHeight / 2}) rotate(-90)`}
        textAnchor="middle"
      >
        {axis.unitName}
      </text>

      {/* Bars, value labels, and day labels */}
      {data.map((item, index) => {
        const barTop = toY(item.value / axis.unit);
        const slotCenter = COLUMN_MARGIN.left + slotWidth * index + slotWidth / 2;
        return (
          <g key={item.key}>
            {item.value > 0 && (
              <rect
                className="chart-bar"
                x={slotCenter - barWidth / 2}
                y={barTop}
                width={barWidth}
                height={plotBottom - barTop}
              >
                <title>{`${item.fullLabel}: ${formatDuration(item.value)}`}</title>
              </rect>
            )}
            <text className="chart-label chart-value-label" x={slotCenter} y={barTop - 6} textAnchor="middle">
              {formatShortDuration(item.value)}
            </text>
            <text className="chart-label" x={slotCenter} y={plotBottom + 22} textAnchor="middle">
              {item.label}
            </text>
          </g>
        );
      })}

      <line
        className="chart-axis-line"
        x1={COLUMN_MARGIN.left}
        x2={COLUMN_MARGIN.left + plotWidth}
        y1={plotBottom}
        y2={plotBottom}
      />
    </>
  );
}

/** Horizontal bars, one row per day, with the day on the left and the value after the bar. */
function RowChart({ data, width, axis }: ChartLayoutProps) {
  const plotWidth = Math.max(width - ROW_MARGIN.left - ROW_MARGIN.right - VALUE_LABEL_WIDTH, 10);
  const plotHeight = data.length * ROW_HEIGHT;
  const plotBottom = ROW_MARGIN.top + plotHeight;
  const barHeight = ROW_HEIGHT - 8;

  /** Converts a value (in axis units) to an x coordinate. */
  const toX = (valueInUnits: number) => ROW_MARGIN.left + (valueInUnits / axis.axisMax) * plotWidth;

  return (
    <>
      {/* Vertical grid lines with value axis labels */}
      {axis.ticks.map((tick) => (
        <g key={tick}>
          <line className="chart-grid-line" x1={toX(tick)} x2={toX(tick)} y1={ROW_MARGIN.top} y2={plotBottom} />
          <text className="chart-label" x={toX(tick)} y={plotBottom + 18} textAnchor="middle">
            {formatTick(tick)}
          </text>
        </g>
      ))}
      <text
        className="chart-label chart-axis-title"
        x={ROW_MARGIN.left + plotWidth / 2}
        y={plotBottom + 42}
        textAnchor="middle"
      >
        {axis.unitName}
      </text>

      {/* Day labels, bars, and value labels */}
      {data.map((item, index) => {
        const rowCenter = ROW_MARGIN.top + ROW_HEIGHT * index + ROW_HEIGHT / 2;
        const barEnd = toX(item.value / axis.unit);
        return (
          <g key={item.key}>
            <text className="chart-label" x={ROW_MARGIN.left - 8} y={rowCenter} textAnchor="end" dominantBaseline="middle">
              {item.fullLabel}
            </text>
            {item.value > 0 && (
              <rect
                className="chart-bar"
                x={ROW_MARGIN.left}
                y={rowCenter - barHeight / 2}
                width={barEnd - ROW_MARGIN.left}
                height={barHeight}
              >
                <title>{`${item.fullLabel}: ${formatDuration(item.value)}`}</title>
              </rect>
            )}
            <text className="chart-label chart-value-label" x={barEnd + 6} y={rowCenter} dominantBaseline="middle">
              {formatDuration(item.value)}
            </text>
          </g>
        );
      })}

      <line
        className="chart-axis-line"
        x1={ROW_MARGIN.left}
        x2={ROW_MARGIN.left}
        y1={ROW_MARGIN.top}
        y2={plotBottom}
      />
    </>
  );
}

interface BarChartProps {
  data: BarChartItem[];
  /** Accessible title of the chart. */
  title: string;
  /** Accessible description of the chart. */
  description: string;
}

export function BarChart({ data, title, description }: BarChartProps) {
  const [containerRef, width] = useElementWidth<HTMLDivElement>(640);
  const titleId = useId();
  const descriptionId = useId();

  const axis = calculateAxis(Math.max(0, ...data.map((item) => item.value)));
  const columnWidth = (width - COLUMN_MARGIN.left - COLUMN_MARGIN.right) / Math.max(data.length, 1);
  const useColumns = columnWidth >= MIN_COLUMN_WIDTH;
  const height = useColumns
    ? COLUMN_CHART_HEIGHT
    : ROW_MARGIN.top + data.length * ROW_HEIGHT + ROW_MARGIN.bottom;

  return (
    <div ref={containerRef} className="bar-chart">
      <svg width={width} height={height} role="img" aria-labelledby={`${titleId} ${descriptionId}`}>
        <title id={titleId}>{title}</title>
        <desc id={descriptionId}>{description}</desc>
        {useColumns ? (
          <ColumnChart data={data} width={width} axis={axis} />
        ) : (
          <RowChart data={data} width={width} axis={axis} />
        )}
      </svg>
    </div>
  );
}

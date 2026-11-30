import type { Direction, Unit } from "@merid/domain";

import type { SeriesPoint } from "@/lib/chart";
import { formatChange, formatValue, joinValue } from "@/lib/format";
import type { FormattedChange } from "@/lib/format";

export const COUNTRY_PERIODS = ["5", "10", "20", "all"] as const;
export type CountryPeriod = (typeof COUNTRY_PERIODS)[number];

const WIDTH = 840;
const HEIGHT = 240;
const PADDING = { right: 48, top: 8, bottom: 24 } as const;
const FUTURE_SLOTS = 2;
const TICK_COUNT = 4;
const YEAR_LABEL_COUNT = 6;
const PERCENT = 100;

export type CountryChartPoint = {
  x: number;
  y: number;
  year: number;
  value: string;
  ghostYear: number | undefined;
  ghostValue: string | undefined;
};

export type CountryChartView = {
  period: CountryPeriod;
  width: number;
  height: number;
  line: string;
  area: string;
  ghost: string | undefined;
  ticks: ReadonlyArray<{ y: number; label: string }>;
  years: ReadonlyArray<{ x: number; label: string }>;
  hatch: { x: number; width: number };
  last: { x: number; y: number };
  high: { x: number; y: number; value: string };
  low: { x: number; y: number; value: string };
  points: ReadonlyArray<CountryChartPoint>;
  range: string;
  ghostRange: string | undefined;
  spanYears: number;
  change: FormattedChange | undefined;
  ghostChange: FormattedChange | undefined;
  alt: string;
};

export type CountryChartInput = {
  series: ReadonlyArray<SeriesPoint>;
  unit: Unit;
  direction: Direction;
  decimals: number;
  locale: string;
  unitLabels: Record<Unit, string>;
  pointsLabel: string;
  describe: (values: {
    from: number;
    to: number;
    start: string;
    end: string;
    futureFrom: number;
    futureTo: number;
  }) => string;
};

function changeBetween(first: SeriesPoint, last: SeriesPoint, input: CountryChartInput) {
  const { unit, direction, locale, pointsLabel } = input;
  if (unit === "percent") {
    return formatChange(
      { value: last[1] - first[1], kind: "points" },
      direction,
      unit,
      locale,
      pointsLabel,
    );
  }
  if (first[1] === 0) return undefined;

  return formatChange(
    { value: ((last[1] - first[1]) / Math.abs(first[1])) * PERCENT, kind: "percent" },
    direction,
    unit,
    locale,
    pointsLabel,
  );
}

function rangeText(points: ReadonlyArray<SeriesPoint>) {
  return `${points[0]?.[0]}–${points.at(-1)?.[0]}`;
}

function buildOne(
  period: CountryPeriod,
  points: ReadonlyArray<SeriesPoint>,
  ghostPoints: ReadonlyArray<SeriesPoint> | undefined,
  input: CountryChartInput,
): CountryChartView | undefined {
  const first = points[0];
  const last = points.at(-1);
  if (!first || !last || points.length < 2) return undefined;

  const format = (value: number) =>
    joinValue(formatValue(value, input.unit, input.decimals, input.locale, input.unitLabels));
  const compact = new Intl.NumberFormat(input.locale, {
    maximumFractionDigits: 1,
    notation: "compact",
  });
  const values = [...points, ...(ghostPoints ?? [])].map(([, value]) => value);
  const lowest = Math.min(...values);
  const highest = Math.max(...values);
  const spread = highest - lowest || Math.abs(highest) * 0.1 || 1;
  const bottomValue = lowest - spread * 0.12;
  const topValue = highest + spread * 0.12;
  const slots = points.length + FUTURE_SLOTS;
  const plotHeight = HEIGHT - PADDING.top - PADDING.bottom;
  const baseline = HEIGHT - PADDING.bottom;
  const x = (index: number) => (index * (WIDTH - PADDING.right)) / (slots - 1);
  const y = (value: number) =>
    PADDING.top + (1 - (value - bottomValue) / (topValue - bottomValue)) * plotHeight;
  const toPath = (series: ReadonlyArray<SeriesPoint>) =>
    series
      .map(
        ([, value], index) =>
          `${index === 0 ? "M" : "L"}${x(index).toFixed(1)} ${y(value).toFixed(1)}`,
      )
      .join(" ");
  const line = toPath(points);
  const lowIndex = points.findIndex(([, value]) => value === lowest);
  const highIndex = points.findIndex(([, value]) => value === highest);
  const lastIndex = points.length - 1;
  const anchor =
    period === "all"
      ? first
      : (points.find(([year]) => year === last[0] - Number(period)) ?? first);
  const labelStep = (slots - 1) / (YEAR_LABEL_COUNT - 1);

  return {
    period,
    width: WIDTH,
    height: HEIGHT,
    line,
    area: `${line} L${x(lastIndex).toFixed(1)} ${baseline} L0 ${baseline} Z`,
    ghost: ghostPoints ? toPath(ghostPoints) : undefined,
    ticks: Array.from({ length: TICK_COUNT }, (_, index) => {
      const value = bottomValue + ((topValue - bottomValue) * (index + 0.5)) / TICK_COUNT;

      return { y: y(value), label: compact.format(value) };
    }),
    years: Array.from({ length: YEAR_LABEL_COUNT }, (_, step) => {
      const index = Math.round(step * labelStep);

      return { x: x(index), label: String(first[0] + index) };
    }),
    hatch: { x: x(lastIndex), width: x(slots - 1) - x(lastIndex) },
    last: { x: x(lastIndex), y: y(last[1]) },
    high: { x: x(highIndex), y: y(highest), value: format(highest) },
    low: { x: x(lowIndex), y: y(lowest), value: format(lowest) },
    points: points.map(([year, value], index) => {
      const ghostPoint = ghostPoints?.[index];

      return {
        x: x(index),
        y: y(value),
        year,
        value: format(value),
        ghostYear: ghostPoint?.[0],
        ghostValue: ghostPoint ? format(ghostPoint[1]) : undefined,
      };
    }),
    range: rangeText(points),
    ghostRange: ghostPoints ? rangeText(ghostPoints) : undefined,
    spanYears: last[0] - anchor[0],
    change: changeBetween(anchor, last, input),
    ghostChange: ghostPoints?.length
      ? changeBetween(ghostPoints[0] ?? first, ghostPoints.at(-1) ?? last, input)
      : undefined,
    alt: input.describe({
      from: first[0],
      to: last[0],
      start: format(first[1]),
      end: format(last[1]),
      futureFrom: last[0] + 1,
      futureTo: last[0] + FUTURE_SLOTS,
    }),
  };
}

export function buildCountryCharts(input: CountryChartInput): CountryChartView[] {
  const { series } = input;
  const windows = [5, 10, 20].flatMap((length) => {
    if (series.length < length) return [];
    const points = series.slice(-length);
    const ghost =
      series.length >= length * 2 && length <= 10 ? series.slice(-length * 2, -length) : undefined;
    const view = buildOne(String(length) as CountryPeriod, points, ghost, input);

    return view ? [view] : [];
  });
  const hasWindowOfSameLength = windows.some((view) => view.points.length === series.length);
  const everything = hasWindowOfSameLength ? undefined : buildOne("all", series, undefined, input);

  return everything ? [...windows, everything] : windows;
}

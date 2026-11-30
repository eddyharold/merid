import type { Change, CountryProfile, ProfileIndicator } from "@merid/application";
import type { Indicator } from "@merid/domain";

import { formatChange, formatValue, joinValue } from "@/lib/format";
import type { FormattedChange } from "@/lib/format";
import type { Translator } from "@/lib/translator";

export const COMPARE_PERIODS = [5, 10, 20] as const;
export type ComparePeriod = (typeof COMPARE_PERIODS)[number];

export const MAX_COMPARED = 5;

const PERCENT = 100;
const TICK_COUNT = 6;
const MARGIN = 0.08;
const YEAR_TOLERANCE: Record<ComparePeriod, number> = { 5: 1, 10: 2, 20: 3 };

export type CompareRow = {
  code: string;
  iso2: string | undefined;
  name: string;
  colorIndex: number;
  from: number | undefined;
  to: number;
  startLabel: string | undefined;
  endLabel: string;
  gain: FormattedChange | undefined;
  rank: number | undefined;
  entry: ProfileIndicator;
};

export type CompareBenchmark = {
  id: "world" | "region";
  to: number;
  endLabel: string;
};

export type CompareChart = {
  rows: ReadonlyArray<CompareRow>;
  benchmarks: ReadonlyArray<CompareBenchmark>;
  axis: ReadonlyArray<{ left: number; label: string }>;
  band: { left: number; width: number } | undefined;
  startYear: number;
  endYear: number;
};

function valueAt(entry: ProfileIndicator, year: number, tolerance: number): number | undefined {
  const nearest = entry.series
    .filter(([candidate]) => Math.abs(candidate - year) <= tolerance)
    .toSorted((left, right) => Math.abs(left[0] - year) - Math.abs(right[0] - year))[0];

  return nearest?.[1];
}

export function buildCompareChart(
  t: Translator,
  locale: string,
  indicator: Indicator,
  profiles: ReadonlyArray<{ profile: CountryProfile; name: string }>,
  period: ComparePeriod,
  unitLabels: Parameters<typeof formatValue>[4],
): CompareChart | undefined {
  const format = (value: number) =>
    joinValue(formatValue(value, indicator.unit, indicator.decimals, locale, unitLabels));
  const own = profiles.flatMap(({ profile, name }, index) => {
    const entry = profile.indicators.find((candidate) => candidate.indicatorId === indicator.id);

    return entry ? [{ profile, name, entry, index }] : [];
  });
  const first = own[0];
  if (!first) return undefined;

  const endYear = Math.max(...own.map(({ entry }) => entry.year));
  const startYear = endYear - period;
  const starts = own.map(({ entry }) => valueAt(entry, startYear, YEAR_TOLERANCE[period]));
  const world = first.entry.groups.world;
  const region = first.entry.groups.region;
  const values = [
    ...own.map(({ entry }) => entry.value),
    ...starts.filter((value) => value !== undefined),
    ...(world === undefined ? [] : [world]),
    ...(region === undefined ? [] : [region]),
  ];
  const rawLow = Math.min(...values);
  const rawHigh = Math.max(...values);
  const margin = (rawHigh - rawLow || Math.abs(rawHigh) || 1) * MARGIN;
  const low = rawLow - margin;
  const span = rawHigh + margin - low;
  const position = (value: number) => ((value - low) / span) * PERCENT;
  const compact = new Intl.NumberFormat(locale, { maximumFractionDigits: 1, notation: "compact" });

  const rows = own.map(({ profile, name, entry, index }, rowIndex): CompareRow => {
    const start = starts[rowIndex];
    const change: Change | undefined =
      start === undefined || start === 0
        ? undefined
        : indicator.unit === "percent"
          ? { value: entry.value - start, kind: "points" }
          : { value: ((entry.value - start) / Math.abs(start)) * PERCENT, kind: "percent" };

    return {
      code: profile.country.code,
      iso2: profile.country.iso2,
      name,
      colorIndex: index,
      from: start === undefined ? undefined : position(start),
      to: position(entry.value),
      startLabel: start === undefined ? undefined : format(start),
      endLabel: format(entry.value),
      gain:
        change &&
        formatChange(change, indicator.direction, indicator.unit, locale, t("trend.points")),
      rank: entry.rank,
      entry,
    };
  });
  const benchmarks: CompareBenchmark[] = [
    ...(world === undefined
      ? []
      : [{ id: "world" as const, to: position(world), endLabel: format(world) }]),
    ...(region === undefined
      ? []
      : [{ id: "region" as const, to: position(region), endLabel: format(region) }]),
  ];
  const band =
    world !== undefined && region !== undefined
      ? {
          left: Math.min(position(world), position(region)),
          width: Math.abs(position(world) - position(region)),
        }
      : undefined;

  return {
    rows,
    benchmarks,
    axis: Array.from({ length: TICK_COUNT }, (_, index) => {
      const value = low + (span * index) / (TICK_COUNT - 1);

      return { left: position(value), label: compact.format(value) };
    }),
    band,
    startYear,
    endYear,
  };
}

import type { Unit } from "./indicator";
import type { Observation } from "./observation";

export const TREND_HORIZONS_YEARS = [1, 5, 10] as const;
export type TrendHorizonYears = (typeof TREND_HORIZONS_YEARS)[number];

const TOLERANCE_YEARS_BY_HORIZON: Record<TrendHorizonYears, number> = { 1: 0, 5: 1, 10: 2 };
const PERCENT_FACTOR = 100;

export type ChangeKind = "points" | "percent";

export type Trend = {
  change: number;
  kind: ChangeKind;
};

export function computeTrend(
  series: ReadonlyArray<Observation>,
  latest: Pick<Observation, "year" | "value">,
  horizonYears: TrendHorizonYears,
  unit: Unit,
): Trend | undefined {
  const reference = findReference(series, latest.year - horizonYears, horizonYears);
  if (!reference) return undefined;

  if (unit === "percent") return { change: latest.value - reference.value, kind: "points" };
  if (reference.value === 0) return undefined;

  const change = ((latest.value - reference.value) / Math.abs(reference.value)) * PERCENT_FACTOR;

  return { change, kind: "percent" };
}

function findReference(
  series: ReadonlyArray<Observation>,
  targetYear: number,
  horizonYears: TrendHorizonYears,
): Observation | undefined {
  const tolerance = TOLERANCE_YEARS_BY_HORIZON[horizonYears];
  const candidates = series.filter(
    (observation) => Math.abs(observation.year - targetYear) <= tolerance,
  );

  return candidates.sort(
    (left, right) => Math.abs(left.year - targetYear) - Math.abs(right.year - targetYear),
  )[0];
}

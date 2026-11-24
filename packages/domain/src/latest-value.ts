import type { Observation } from "./observation";
import type { AreaCode } from "./shared/brand";

export const LATEST_WINDOW_YEARS = 10;
export const STALE_AFTER_YEARS = 5;

export type LatestValue = {
  year: number;
  value: number;
  isStale: boolean;
};

export type SeriesByArea = ReadonlyMap<AreaCode, ReadonlyArray<Observation>>;

export function groupByArea(observations: ReadonlyArray<Observation>): SeriesByArea {
  const seriesByArea = new Map<AreaCode, Observation[]>();

  for (const observation of observations) {
    const series = seriesByArea.get(observation.areaCode) ?? [];
    series.push(observation);
    seriesByArea.set(observation.areaCode, series);
  }
  for (const series of seriesByArea.values()) {
    series.sort((left, right) => left.year - right.year);
  }

  return seriesByArea;
}

export function findLatestValue(
  series: ReadonlyArray<Observation>,
  currentYear: number,
): LatestValue | undefined {
  const latest = series.at(-1);
  if (!latest) return undefined;

  const age = currentYear - latest.year;
  if (age > LATEST_WINDOW_YEARS) return undefined;

  return { year: latest.year, value: latest.value, isStale: age > STALE_AFTER_YEARS };
}

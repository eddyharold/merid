import { median } from "@merid/domain";
import type { AreaCode, ChangeKind, Direction, IndicatorId, Unit } from "@merid/domain";

import type { SnapshotReader } from "../ports";
import type { CountryIndicatorEntry, SnapshotArea } from "../snapshot/types";

const PERCENT_FACTOR = 100;

export type Change = { value: number; kind: ChangeKind };

export type CountryRecord = {
  country: { code: AreaCode; iso2: string | undefined; name: string };
  regionCode: AreaCode | undefined;
  regionName: string | undefined;
  incomeCode: AreaCode | undefined;
  entries: Readonly<Record<string, CountryIndicatorEntry>>;
};

export async function loadCountryRecords(
  reader: SnapshotReader,
  areas: ReadonlyArray<SnapshotArea>,
): Promise<CountryRecord[]> {
  const namesByCode = new Map(areas.map((area) => [area.code, area.name]));
  const countries = areas.filter((area) => area.type === "country");
  const files = await Promise.all(countries.map((area) => reader.country(area.code)));

  return countries.flatMap((area, index) => {
    const file = files[index];
    if (!file) return [];

    return [
      {
        country: { code: area.code, iso2: area.iso2, name: area.name },
        regionCode: area.regionCode,
        regionName: area.regionCode ? namesByCode.get(area.regionCode) : undefined,
        incomeCode: area.incomeCode,
        entries: file.indicators,
      },
    ];
  });
}

export function toChange(
  value: number | undefined,
  kind: ChangeKind | undefined,
): Change | undefined {
  return value === undefined || kind === undefined ? undefined : { value, kind };
}

export function isFavorable(direction: Direction, change: number): boolean {
  if (direction === "neutral") return false;

  return direction === "higher_better" ? change > 0 : change < 0;
}

export function medianChange(unit: Unit, before: number, after: number): Change | undefined {
  if (unit === "percent") return { value: after - before, kind: "points" };
  if (before === 0) return undefined;

  return { value: ((after - before) / Math.abs(before)) * PERCENT_FACTOR, kind: "percent" };
}

export function medianSeries(
  indicatorId: IndicatorId,
  records: ReadonlyArray<CountryRecord>,
): (readonly [number, number])[] {
  const valuesByYear = new Map<number, number[]>();

  for (const record of records) {
    for (const [year, value] of record.entries[indicatorId]?.series ?? []) {
      valuesByYear.set(year, [...(valuesByYear.get(year) ?? []), value]);
    }
  }

  return [...valuesByYear.entries()]
    .toSorted(([left], [right]) => left - right)
    .flatMap(([year, values]) => {
      const middle = median(values);

      return middle === undefined ? [] : [[year, middle] as const];
    });
}

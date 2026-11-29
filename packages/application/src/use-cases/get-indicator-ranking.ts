import type { AreaCode, IndicatorId } from "@merid/domain";

import type { SnapshotReader } from "../ports";
import type { SnapshotArea, SnapshotIndicator } from "../snapshot/types";
import { loadCountryRecords, medianChange, medianSeries, toChange } from "./country-records";
import type { Change, CountryRecord } from "./country-records";

const BIN_COUNT = 20;
const MEDIAN_PERIOD = 5;
const RECORD_ROWS = 3;

export type RankingGroup = { code: AreaCode; name: string; count: number };

export type RankingRow = {
  rank: number;
  country: { code: AreaCode; iso2: string | undefined; name: string };
  regionCode: AreaCode | undefined;
  regionName: string | undefined;
  incomeCode: AreaCode | undefined;
  year: number;
  value: number;
  isNewData: boolean;
  isRecord: boolean;
  change1y: Change | undefined;
  change5y: Change | undefined;
  change10y: Change | undefined;
};

export type RankingDistribution = {
  min: number;
  max: number;
  worldValue: number | undefined;
  counts: ReadonlyArray<number>;
};

export type IndicatorRanking = {
  generatedAt: string;
  indicator: SnapshotIndicator;
  source: { name: string; license: string; url: string } | undefined;
  year: number;
  countryCount: number;
  worldValue: number | undefined;
  medianValue: number | undefined;
  medianChange5y: Change | undefined;
  topValue: number | undefined;
  topCount: number;
  rows: ReadonlyArray<RankingRow>;
  regions: ReadonlyArray<RankingGroup>;
  incomes: ReadonlyArray<RankingGroup>;
  records: ReadonlyArray<RankingRow>;
  distribution: RankingDistribution | undefined;
};

export class GetIndicatorRanking {
  constructor(private readonly reader: SnapshotReader) {}

  async execute(indicatorId: IndicatorId): Promise<IndicatorRanking | undefined> {
    const [meta, areas, news] = await Promise.all([
      this.reader.meta(),
      this.reader.areas(),
      this.reader.news(),
    ]);
    const indicator = meta.indicators.find((candidate) => candidate.id === indicatorId);
    if (!indicator) return undefined;

    const records = await loadCountryRecords(this.reader, areas);
    const newDataAreas = new Set(
      news
        .filter((item) => item.type === "new_data" && item.indicatorId === indicatorId)
        .map((item) => item.areaCode),
    );
    const rows = buildRows(indicator.id, records, newDataAreas);
    const top = rows[0];
    const series = medianSeries(indicator.id, records);
    const latest = series.at(-1);
    const reference = series.find(
      ([year]) => latest !== undefined && year === latest[0] - MEDIAN_PERIOD,
    );
    const values = rows.map((row) => row.value);
    const worldValue = sampleEntry(indicator.id, records)?.groups.world;

    return {
      generatedAt: meta.generatedAt,
      indicator,
      source: meta.sources.find((source) => source.id === indicator.databaseId),
      year: top?.year ?? 0,
      countryCount: records.length,
      worldValue,
      medianValue: latest?.[1],
      medianChange5y:
        latest && reference ? medianChange(indicator.unit, reference[1], latest[1]) : undefined,
      topValue: top?.value,
      topCount: top ? rows.filter((row) => row.rank === top.rank).length : 0,
      rows,
      regions: countGroups(
        areas,
        "region",
        rows.map((row) => row.regionCode),
      ),
      incomes: countGroups(
        areas,
        "income_group",
        rows.map((row) => row.incomeCode),
      ),
      records: rows.filter((row) => row.isRecord).slice(0, RECORD_ROWS),
      distribution: buildDistribution(values, worldValue),
    };
  }
}

function sampleEntry(indicatorId: IndicatorId, records: ReadonlyArray<CountryRecord>) {
  return records.map((record) => record.entries[indicatorId]).find((entry) => entry !== undefined);
}

function buildRows(
  indicatorId: IndicatorId,
  records: ReadonlyArray<CountryRecord>,
  newDataAreas: ReadonlySet<AreaCode | undefined>,
): RankingRow[] {
  return records
    .flatMap((record): RankingRow[] => {
      const entry = record.entries[indicatorId];
      if (entry?.rank === undefined) return [];

      return [
        {
          rank: entry.rank,
          country: record.country,
          regionCode: record.regionCode,
          regionName: record.regionName,
          incomeCode: record.incomeCode,
          year: entry.year,
          value: entry.value,
          isNewData: newDataAreas.has(record.country.code),
          isRecord: entry.isRecord,
          change1y: toChange(entry.change1y, entry.changeKind),
          change5y: toChange(entry.change5y, entry.changeKind),
          change10y: toChange(entry.change10y, entry.changeKind),
        },
      ];
    })
    .toSorted(
      (left, right) =>
        left.rank - right.rank || left.country.name.localeCompare(right.country.name),
    );
}

function countGroups(
  areas: ReadonlyArray<SnapshotArea>,
  type: SnapshotArea["type"],
  codes: ReadonlyArray<AreaCode | undefined>,
): RankingGroup[] {
  const counts = new Map<AreaCode, number>();
  for (const code of codes) {
    if (code !== undefined) counts.set(code, (counts.get(code) ?? 0) + 1);
  }

  return areas
    .filter((area) => area.type === type && counts.has(area.code))
    .map((area) => ({ code: area.code, name: area.name, count: counts.get(area.code) ?? 0 }))
    .toSorted((left, right) => right.count - left.count || left.name.localeCompare(right.name));
}

function buildDistribution(
  values: ReadonlyArray<number>,
  worldValue: number | undefined,
): RankingDistribution | undefined {
  if (values.length === 0) return undefined;

  const min = Math.min(...values);
  const max = Math.max(...values);
  const width = (max - min) / BIN_COUNT || 1;
  const counts = Array.from({ length: BIN_COUNT }, () => 0);
  for (const value of values) {
    const index = Math.min(BIN_COUNT - 1, Math.floor((value - min) / width));
    counts[index] = (counts[index] ?? 0) + 1;
  }

  return { min, max, worldValue, counts };
}

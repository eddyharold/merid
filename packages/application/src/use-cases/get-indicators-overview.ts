import type { Direction, IndicatorId, ThemeId, Unit } from "@merid/domain";

import type { SnapshotReader } from "../ports";
import type { SnapshotIndicator } from "../snapshot/types";
import { loadCountryRecords, medianChange, medianSeries } from "./country-records";
import type { Change, CountryRecord } from "./country-records";

const TREND_YEARS = 10;

export type IndicatorOverviewRow = {
  indicatorId: IndicatorId;
  themeId: ThemeId;
  unit: Unit;
  direction: Direction;
  decimals: number;
  year: number | undefined;
  coveredCount: number;
  worldValue: number | undefined;
  change10y: Change | undefined;
  series: ReadonlyArray<readonly [year: number, value: number]>;
  leader:
    | {
        country: { code: string; iso2: string | undefined; name: string };
        value: number;
        tiedCount: number;
      }
    | undefined;
};

export type IndicatorsOverview = {
  generatedAt: string;
  countryCount: number;
  indicators: ReadonlyArray<IndicatorOverviewRow>;
};

export class GetIndicatorsOverview {
  constructor(private readonly reader: SnapshotReader) {}

  async execute(): Promise<IndicatorsOverview> {
    const [meta, areas] = await Promise.all([this.reader.meta(), this.reader.areas()]);
    const records = await loadCountryRecords(this.reader, areas);

    return {
      generatedAt: meta.generatedAt,
      countryCount: records.length,
      indicators: meta.indicators.map((indicator) => buildRow(indicator, records)),
    };
  }
}

function buildRow(
  indicator: SnapshotIndicator,
  records: ReadonlyArray<CountryRecord>,
): IndicatorOverviewRow {
  const ranked = records
    .flatMap((record) => {
      const entry = record.entries[indicator.id];

      return entry?.rank === undefined ? [] : [{ record, entry, rank: entry.rank }];
    })
    .toSorted((left, right) => left.rank - right.rank);
  const first = ranked[0];
  const series = medianSeries(indicator.id, records).slice(-(TREND_YEARS + 1));
  const latest = series.at(-1);
  const reference = series.find(
    ([year]) => latest !== undefined && year === latest[0] - TREND_YEARS,
  );

  return {
    indicatorId: indicator.id,
    themeId: indicator.themeId,
    unit: indicator.unit,
    direction: indicator.direction,
    decimals: indicator.decimals,
    year: first?.entry.year,
    coveredCount: ranked.length,
    worldValue: first?.entry.groups.world,
    change10y:
      latest && reference ? medianChange(indicator.unit, reference[1], latest[1]) : undefined,
    series,
    leader: first && {
      country: first.record.country,
      value: first.entry.value,
      tiedCount: ranked.filter((candidate) => candidate.rank === first.rank).length - 1,
    },
  };
}

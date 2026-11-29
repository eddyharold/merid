import { median } from "@merid/domain";
import type { AreaCode, ChangeKind, Direction, IndicatorId, ThemeId, Unit } from "@merid/domain";

import type { SnapshotReader } from "../ports";
import type { CountryIndicatorEntry, SnapshotArea, SnapshotIndicator } from "../snapshot/types";

export const FEATURED_INDICATOR_ID = "SP.DYN.LE00.IN";
export const HOME_CARD_INDICATOR_IDS = [
  "EG.ELC.ACCS.ZS",
  "NY.GDP.PCAP.PP.CD",
  "IT.NET.USER.ZS",
  "SL.UEM.TOTL.ZS",
  "SH.DYN.MORT",
  "SE.PRM.CMPT.ZS",
  "EN.GHG.CO2.PC.CE.AR5",
  "SP.POP.TOTL",
] as const;

const TABLE_ROWS = 8;
const PROGRESS_ROWS = 7;
const CARD_ROWS = 3;
const SPARK_YEARS = 10;
const PERCENT_FACTOR = 100;

export type Change = { value: number; kind: ChangeKind };

export type HomeCountry = { code: AreaCode; iso2: string | undefined; name: string };

export type HomeFeatured = {
  indicatorId: IndicatorId;
  themeId: ThemeId;
  unit: Unit;
  direction: Direction;
  decimals: number;
  year: number;
  value: number;
  change1y: Change | undefined;
  rankedCount: number;
  series: ReadonlyArray<readonly [year: number, value: number]>;
};

export type HomeProgress = {
  country: HomeCountry;
  indicatorId: IndicatorId;
  direction: Direction;
  change: Change;
};

export type HomeCard = {
  indicatorId: IndicatorId;
  themeId: ThemeId;
  unit: Unit;
  direction: Direction;
  decimals: number;
  year: number;
  worldValue: number | undefined;
  change5y: Change | undefined;
  rankedCount: number;
  leaders: ReadonlyArray<{ country: HomeCountry; value: number; change1y: Change | undefined }>;
};

export type HomeTableRow = {
  rank: number | undefined;
  country: HomeCountry;
  regionName: string | undefined;
  year: number;
  value: number;
  isNewData: boolean;
  change1y: Change | undefined;
  change5y: Change | undefined;
  change10y: Change | undefined;
  series: ReadonlyArray<readonly [year: number, value: number]>;
};

export type HomeOverview = {
  generatedAt: string;
  indicatorCount: number;
  featured: HomeFeatured | undefined;
  progress: ReadonlyArray<HomeProgress>;
  cards: ReadonlyArray<HomeCard>;
  table: Readonly<{
    ranking: ReadonlyArray<HomeTableRow>;
    progress: ReadonlyArray<HomeTableRow>;
    newData: ReadonlyArray<HomeTableRow>;
  }>;
};

type CountryRecord = {
  country: HomeCountry;
  regionName: string | undefined;
  entries: Readonly<Record<string, CountryIndicatorEntry>>;
};

export class GetHomeOverview {
  constructor(private readonly reader: SnapshotReader) {}

  async execute(): Promise<HomeOverview> {
    const [meta, areas, news] = await Promise.all([
      this.reader.meta(),
      this.reader.areas(),
      this.reader.news(),
    ]);
    const records = await this.loadCountryRecords(areas);
    const indicatorsById = new Map<string, SnapshotIndicator>(
      meta.indicators.map((indicator) => [indicator.id, indicator]),
    );
    const featuredIndicator = indicatorsById.get(FEATURED_INDICATOR_ID);
    const newDataAreas = new Set(
      news
        .filter((item) => item.type === "new_data" && item.indicatorId === FEATURED_INDICATOR_ID)
        .map((item) => item.areaCode),
    );

    return {
      generatedAt: meta.generatedAt,
      indicatorCount: meta.indicators.length,
      featured: featuredIndicator && buildFeatured(featuredIndicator, records),
      progress: buildProgress(meta.indicators, records),
      cards: HOME_CARD_INDICATOR_IDS.flatMap((id) => {
        const indicator = indicatorsById.get(id);

        return indicator ? [buildCard(indicator, records)] : [];
      }),
      table: featuredIndicator
        ? buildTables(featuredIndicator, records, newDataAreas)
        : { ranking: [], progress: [], newData: [] },
    };
  }

  private async loadCountryRecords(areas: ReadonlyArray<SnapshotArea>): Promise<CountryRecord[]> {
    const namesByCode = new Map(areas.map((area) => [area.code, area.name]));
    const countries = areas.filter((area) => area.type === "country");
    const files = await Promise.all(countries.map((area) => this.reader.country(area.code)));

    return countries.flatMap((area, index) => {
      const file = files[index];
      if (!file) return [];

      return [
        {
          country: { code: area.code, iso2: area.iso2, name: area.name },
          regionName: area.regionCode ? namesByCode.get(area.regionCode) : undefined,
          entries: file.indicators,
        },
      ];
    });
  }
}

function toChange(value: number | undefined, kind: ChangeKind | undefined): Change | undefined {
  return value === undefined || kind === undefined ? undefined : { value, kind };
}

function isFavorable(direction: Direction, change: number): boolean {
  if (direction === "neutral") return false;

  return direction === "higher_better" ? change > 0 : change < 0;
}

function buildFeatured(
  indicator: SnapshotIndicator,
  records: ReadonlyArray<CountryRecord>,
): HomeFeatured | undefined {
  const series = medianSeries(indicator.id, records);
  const last = series.at(-1);
  if (!last) return undefined;

  const previous = series.find(([year]) => year === last[0] - 1);
  const rankedCount = records.filter(
    (record) => record.entries[indicator.id]?.rank !== undefined,
  ).length;

  return {
    indicatorId: indicator.id,
    themeId: indicator.themeId,
    unit: indicator.unit,
    direction: indicator.direction,
    decimals: indicator.decimals,
    year: last[0],
    value: last[1],
    change1y: previous ? medianChange(indicator.unit, previous[1], last[1]) : undefined,
    rankedCount,
    series,
  };
}

function medianChange(unit: Unit, before: number, after: number): Change | undefined {
  if (unit === "percent") return { value: after - before, kind: "points" };
  if (before === 0) return undefined;

  return { value: ((after - before) / Math.abs(before)) * PERCENT_FACTOR, kind: "percent" };
}

function medianSeries(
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

function buildProgress(
  indicators: ReadonlyArray<SnapshotIndicator>,
  records: ReadonlyArray<CountryRecord>,
): HomeProgress[] {
  const comparable = indicators.filter(
    (indicator) => indicator.unit === "percent" && indicator.direction !== "neutral",
  );
  const candidates = comparable.flatMap((indicator) =>
    records.flatMap((record): HomeProgress[] => {
      const entry = record.entries[indicator.id];
      const change = toChange(entry?.change5y, entry?.changeKind);
      if (!entry || entry.isStale || !change) return [];
      if (!isFavorable(indicator.direction, change.value)) return [];

      return [
        {
          country: record.country,
          indicatorId: indicator.id,
          direction: indicator.direction,
          change,
        },
      ];
    }),
  );

  return candidates
    .toSorted((left, right) => Math.abs(right.change.value) - Math.abs(left.change.value))
    .slice(0, PROGRESS_ROWS);
}

function buildCard(indicator: SnapshotIndicator, records: ReadonlyArray<CountryRecord>): HomeCard {
  const ranked = records
    .flatMap((record) => {
      const entry = record.entries[indicator.id];

      return entry?.rank === undefined ? [] : [{ record, entry, rank: entry.rank }];
    })
    .toSorted((left, right) => left.rank - right.rank);
  const sample = ranked[0]?.entry;

  return {
    indicatorId: indicator.id,
    themeId: indicator.themeId,
    unit: indicator.unit,
    direction: indicator.direction,
    decimals: indicator.decimals,
    year: sample?.year ?? 0,
    worldValue: sample?.groups.world,
    change5y: toChange(sample?.change5y, sample?.changeKind),
    rankedCount: ranked.length,
    leaders: ranked.slice(0, CARD_ROWS).map(({ record, entry }) => ({
      country: record.country,
      value: entry.value,
      change1y: toChange(entry.change1y, entry.changeKind),
    })),
  };
}

function buildTables(
  indicator: SnapshotIndicator,
  records: ReadonlyArray<CountryRecord>,
  newDataAreas: ReadonlySet<AreaCode | undefined>,
): HomeOverview["table"] {
  const rows = records.flatMap((record): HomeTableRow[] => {
    const entry = record.entries[indicator.id];
    if (!entry || entry.isStale) return [];

    return [
      {
        rank: entry.rank,
        country: record.country,
        regionName: record.regionName,
        year: entry.year,
        value: entry.value,
        isNewData: newDataAreas.has(record.country.code),
        change1y: toChange(entry.change1y, entry.changeKind),
        change5y: toChange(entry.change5y, entry.changeKind),
        change10y: toChange(entry.change10y, entry.changeKind),
        series: entry.series.slice(-SPARK_YEARS),
      },
    ];
  });
  const byRank = (left: HomeTableRow, right: HomeTableRow) =>
    (left.rank ?? Number.POSITIVE_INFINITY) - (right.rank ?? Number.POSITIVE_INFINITY);
  const byTenYearGain = (left: HomeTableRow, right: HomeTableRow) =>
    Math.abs(right.change10y?.value ?? 0) - Math.abs(left.change10y?.value ?? 0);

  return {
    ranking: rows
      .filter((row) => row.rank !== undefined)
      .toSorted(byRank)
      .slice(0, TABLE_ROWS),
    progress: rows
      .filter((row) => row.change10y && isFavorable(indicator.direction, row.change10y.value))
      .toSorted(byTenYearGain)
      .slice(0, TABLE_ROWS),
    newData: rows
      .filter((row) => row.isNewData)
      .toSorted(byRank)
      .slice(0, TABLE_ROWS),
  };
}

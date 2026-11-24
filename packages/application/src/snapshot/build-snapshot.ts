import { SOURCE_DATABASES } from "@merid/domain";
import type {
  Area,
  AreaCode,
  Indicator,
  IndicatorStat,
  LandBorders,
  NewsItem,
  Observation,
  RunId,
} from "@merid/domain";

import type { SimilarAreas } from "../ports";
import { SNAPSHOT_SCHEMA_VERSION } from "./types";
import type {
  AreasFile,
  CountryFile,
  CountryIndicatorEntry,
  IndicatorFile,
  MetaFile,
  NewsIndexFile,
  SnapshotFile,
  SnapshotNewsItem,
} from "./types";

export const SERIES_YEARS = 20;
const DECIMAL_PRECISION = 10_000;

export type SnapshotInput = {
  runId: RunId;
  generatedAt: Date;
  currentYear: number;
  indicators: ReadonlyArray<Indicator>;
  areas: ReadonlyArray<Area>;
  landBorders: LandBorders;
  stats: ReadonlyArray<IndicatorStat>;
  similarAreas: SimilarAreas;
  observations: ReadonlyArray<Observation>;
  news: ReadonlyArray<NewsItem>;
};

export function buildSnapshot(input: SnapshotInput): SnapshotFile[] {
  const statsByIndicator = groupBy(input.stats, (stat) => stat.indicatorId);
  const publishedIndicators = input.indicators
    .filter((indicator) => statsByIndicator.has(indicator.id))
    .toSorted((left, right) => left.id.localeCompare(right.id));

  return [
    jsonFile("meta.json", buildMeta(input, publishedIndicators)),
    jsonFile("areas.json", buildAreas(input)),
    ...buildCountryFiles(input),
    ...publishedIndicators.map((indicator) =>
      jsonFile(
        `indicateurs/${toFileName(indicator.id)}.json`,
        buildIndicatorFile(indicator, statsByIndicator.get(indicator.id) ?? []),
      ),
    ),
    ...buildNewsFiles(input.news),
  ];
}

export function toFileName(id: string): string {
  return id.replaceAll(".", "_");
}

function jsonFile(path: string, content: unknown): SnapshotFile {
  return { path, content: `${JSON.stringify(content)}\n` };
}

function round(value: number): number {
  return Math.round(value * DECIMAL_PRECISION) / DECIMAL_PRECISION;
}

function roundOptional(value: number | undefined): number | undefined {
  return value === undefined ? undefined : round(value);
}

function buildMeta(input: SnapshotInput, indicators: ReadonlyArray<Indicator>): MetaFile {
  const databaseIds = new Set(indicators.map((indicator) => indicator.databaseId));

  return {
    schemaVersion: SNAPSHOT_SCHEMA_VERSION,
    runId: input.runId,
    generatedAt: input.generatedAt.toISOString(),
    indicators: indicators.map((indicator) => ({
      id: indicator.id,
      themeId: indicator.themeId,
      direction: indicator.direction,
      unit: indicator.unit,
      decimals: indicator.decimals,
      thresholds: indicator.thresholds,
      databaseId: indicator.databaseId,
    })),
    sources: SOURCE_DATABASES.filter((source) => databaseIds.has(source.id)),
  };
}

function buildAreas(input: SnapshotInput): AreasFile {
  return input.areas
    .toSorted((left, right) => left.code.localeCompare(right.code))
    .map((area) => ({
      code: area.code,
      iso2: area.iso2,
      name: area.name,
      type: area.type,
      regionCode: area.regionCode,
      incomeCode: area.incomeCode,
      neighbors: sortedOrUndefined(input.landBorders.get(area.code)),
      similar: input.similarAreas.get(area.code),
    }));
}

function sortedOrUndefined(
  codes: ReadonlyArray<AreaCode> | undefined,
): ReadonlyArray<AreaCode> | undefined {
  return codes && codes.length > 0 ? codes.toSorted() : undefined;
}

function buildCountryFiles(input: SnapshotInput): SnapshotFile[] {
  const statsByArea = groupBy(input.stats, (stat) => stat.areaCode);
  const seriesByKey = groupRecentSeries(input.observations, input.currentYear);

  return input.areas
    .filter((area) => area.type === "country")
    .toSorted((left, right) => left.code.localeCompare(right.code))
    .map((area) => {
      const entries = (statsByArea.get(area.code) ?? [])
        .toSorted((left, right) => left.indicatorId.localeCompare(right.indicatorId))
        .map((stat) => [stat.indicatorId, toCountryEntry(stat, seriesByKey)] as const);
      const file: CountryFile = { areaCode: area.code, indicators: Object.fromEntries(entries) };

      return jsonFile(`pays/${area.code}.json`, file);
    });
}

function groupRecentSeries(
  observations: ReadonlyArray<Observation>,
  currentYear: number,
): Map<string, SeriesPoint[]> {
  const oldestYear = currentYear - SERIES_YEARS + 1;
  const series = new Map<string, SeriesPoint[]>();

  for (const observation of observations) {
    if (observation.year < oldestYear) continue;

    const key = seriesKey(observation.indicatorId, observation.areaCode);
    const points = series.get(key) ?? [];
    points.push([observation.year, round(observation.value)]);
    series.set(key, points);
  }
  for (const points of series.values()) points.sort((left, right) => left[0] - right[0]);

  return series;
}

function seriesKey(indicatorId: string, areaCode: string): string {
  return `${indicatorId}:${areaCode}`;
}

function toCountryEntry(
  stat: IndicatorStat,
  seriesByKey: ReadonlyMap<string, ReadonlyArray<SeriesPoint>>,
): CountryIndicatorEntry {
  return {
    year: stat.latestYear,
    value: round(stat.latestValue),
    isStale: stat.isStale,
    rank: stat.rank,
    rankTotal: stat.rankTotal,
    regionRank: stat.regionRank,
    change1y: roundOptional(stat.change1y),
    change5y: roundOptional(stat.change5y),
    change10y: roundOptional(stat.change10y),
    changeKind: stat.changeKind,
    groups: {
      world: roundOptional(stat.groupWorld),
      region: roundOptional(stat.groupRegion),
      income: roundOptional(stat.groupIncome),
      neighbors: roundOptional(stat.groupNeighbors),
      similar: roundOptional(stat.groupSimilar),
    },
    neighborsBehind: stat.neighborsBehind,
    neighborsTotal: stat.neighborsTotal,
    isRecord: stat.isRecord,
    series: seriesByKey.get(seriesKey(stat.indicatorId, stat.areaCode)) ?? [],
  };
}

function buildIndicatorFile(
  indicator: Indicator,
  stats: ReadonlyArray<IndicatorStat>,
): IndicatorFile {
  const entries = stats
    .toSorted(
      (left, right) =>
        (left.rank ?? Number.POSITIVE_INFINITY) - (right.rank ?? Number.POSITIVE_INFINITY) ||
        left.areaCode.localeCompare(right.areaCode),
    )
    .map((stat) => ({
      areaCode: stat.areaCode,
      year: stat.latestYear,
      value: round(stat.latestValue),
      isStale: stat.isStale,
      rank: stat.rank,
    }));

  return { indicatorId: indicator.id, entries };
}

function buildNewsFiles(news: ReadonlyArray<NewsItem>): SnapshotFile[] {
  const items = news
    .toSorted(
      (left, right) =>
        right.createdAt.getTime() - left.createdAt.getTime() ||
        right.score - left.score ||
        left.id.localeCompare(right.id),
    )
    .map(toSnapshotNews);
  const index: NewsIndexFile = items;

  return [
    jsonFile("actualites/index.json", index),
    ...items.map((item) => jsonFile(`actualites/items/${item.id}.json`, item)),
  ];
}

function toSnapshotNews(item: NewsItem): SnapshotNewsItem {
  return {
    id: item.id,
    type: item.type,
    areaCode: item.areaCode,
    regionCode: item.regionCode,
    indicatorId: item.indicatorId,
    year: item.year,
    score: round(item.score),
    params: item.params,
    createdAt: item.createdAt.toISOString(),
  };
}

type SeriesPoint = readonly [year: number, value: number];

function groupBy<T, K>(items: ReadonlyArray<T>, keyOf: (item: T) => K): Map<K, T[]> {
  const groups = new Map<K, T[]>();

  for (const item of items) {
    const key = keyOf(item);
    const group = groups.get(key) ?? [];
    group.push(item);
    groups.set(key, group);
  }

  return groups;
}

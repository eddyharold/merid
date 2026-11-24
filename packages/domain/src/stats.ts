import type { Area } from "./area";
import type { Indicator } from "./indicator";
import { findLatestValue, groupByArea } from "./latest-value";
import type { LatestValue, SeriesByArea } from "./latest-value";
import { resolveNeighbors } from "./neighbors";
import type { LandBorders } from "./neighbors";
import type { Observation } from "./observation";
import { computeRanks, isBetter } from "./ranking";
import type { Rank, RankEntry } from "./ranking";
import type { AreaCode, IndicatorId } from "./shared/brand";
import { median } from "./statistics";
import { TREND_HORIZONS_YEARS, computeTrend } from "./trends";
import type { ChangeKind } from "./trends";

const WORLD_CODE = "WLD";

export type IndicatorStat = {
  indicatorId: IndicatorId;
  areaCode: AreaCode;
  latestYear: number;
  latestValue: number;
  isStale: boolean;
  rank: number | undefined;
  rankTotal: number | undefined;
  regionRank: number | undefined;
  change1y: number | undefined;
  change5y: number | undefined;
  change10y: number | undefined;
  changeKind: ChangeKind | undefined;
  groupWorld: number | undefined;
  groupRegion: number | undefined;
  groupIncome: number | undefined;
  groupNeighbors: number | undefined;
  groupSimilar: number | undefined;
  neighborsBehind: number | undefined;
  neighborsTotal: number | undefined;
  isRecord: boolean;
};

export type ComputeIndicatorStatsInput = {
  indicator: Indicator;
  observations: ReadonlyArray<Observation>;
  areas: ReadonlyArray<Area>;
  landBorders: LandBorders;
  similarAreas: ReadonlyMap<AreaCode, ReadonlyArray<AreaCode>>;
  currentYear: number;
};

type Context = ComputeIndicatorStatsInput & {
  seriesByArea: SeriesByArea;
  latestByArea: ReadonlyMap<AreaCode, LatestValue>;
  countries: ReadonlyArray<Area>;
  worldRanks: ReadonlyMap<AreaCode, Rank>;
  regionRanks: ReadonlyMap<AreaCode, Rank>;
  worldValue: number | undefined;
};

export function computeIndicatorStats(input: ComputeIndicatorStatsInput): IndicatorStat[] {
  const context = buildContext(input);

  return context.countries.flatMap((country) => {
    const latest = context.latestByArea.get(country.code);

    return latest ? [buildStat(country, latest, context)] : [];
  });
}

function buildContext(input: ComputeIndicatorStatsInput): Context {
  const seriesByArea = groupByArea(input.observations);
  const countries = input.areas.filter((area) => area.type === "country");
  const latestByArea = new Map<AreaCode, LatestValue>();
  for (const [code, series] of seriesByArea) {
    const latest = findLatestValue(series, input.currentYear);
    if (latest) latestByArea.set(code, latest);
  }

  const rankable = countries.filter((country) => latestByArea.get(country.code)?.isStale === false);
  const entries = rankable.map((country) => ({
    area: country,
    value: latestByArea.get(country.code)?.value ?? 0,
  }));
  const worldRanks = computeRanks(
    entries.map(({ area, value }) => ({ areaCode: area.code, value })),
    input.indicator.direction,
  );

  return {
    ...input,
    seriesByArea,
    latestByArea,
    countries,
    worldRanks,
    regionRanks: computeRegionRanks(entries, input.indicator),
    worldValue:
      latestByArea.get(WORLD_CODE as AreaCode)?.value ?? median(entries.map((e) => e.value)),
  };
}

function computeRegionRanks(
  entries: ReadonlyArray<{ area: Area; value: number }>,
  indicator: Indicator,
): Map<AreaCode, Rank> {
  const entriesByRegion = new Map<AreaCode, RankEntry[]>();
  for (const { area, value } of entries) {
    if (!area.regionCode) continue;

    const regionEntries = entriesByRegion.get(area.regionCode) ?? [];
    regionEntries.push({ areaCode: area.code, value });
    entriesByRegion.set(area.regionCode, regionEntries);
  }

  const regionRanks = new Map<AreaCode, Rank>();
  for (const regionEntries of entriesByRegion.values()) {
    for (const [code, rank] of computeRanks(regionEntries, indicator.direction)) {
      regionRanks.set(code, rank);
    }
  }

  return regionRanks;
}

function buildStat(country: Area, latest: LatestValue, context: Context): IndicatorStat {
  const { indicator } = context;
  const series = context.seriesByArea.get(country.code) ?? [];
  const latestObservation = { year: latest.year, value: latest.value };
  const trends = TREND_HORIZONS_YEARS.map((horizon) =>
    computeTrend(series, latestObservation, horizon, indicator.unit),
  );
  const neighborValues = resolveNeighborValues(country, context);
  const rank = context.worldRanks.get(country.code);

  return {
    indicatorId: indicator.id,
    areaCode: country.code,
    latestYear: latest.year,
    latestValue: latest.value,
    isStale: latest.isStale,
    rank: rank?.rank,
    rankTotal: rank?.total,
    regionRank: context.regionRanks.get(country.code)?.rank,
    change1y: trends[0]?.change,
    change5y: trends[1]?.change,
    change10y: trends[2]?.change,
    changeKind: trends.find((trend) => trend !== undefined)?.kind,
    groupWorld: context.worldValue,
    groupRegion: computeAggregateValue(country.regionCode, country, context, "regionCode"),
    groupIncome: computeAggregateValue(country.incomeCode, country, context, "incomeCode"),
    groupNeighbors: median(neighborValues),
    groupSimilar: median(collectValues(context.similarAreas.get(country.code) ?? [], context)),
    neighborsBehind: countNeighborsBehind(latest.value, neighborValues, context),
    neighborsTotal: indicator.direction === "neutral" ? undefined : neighborValues.length,
    isRecord: isRecord(series, latest, indicator),
  };
}

function resolveNeighborValues(country: Area, context: Context): ReadonlyArray<number> {
  const neighbors = resolveNeighbors({
    area: country,
    landBorders: context.landBorders,
    countries: context.countries,
    hasValue: (code) => context.latestByArea.get(code)?.isStale === false,
  });

  return collectValues(neighbors, context);
}

function collectValues(codes: ReadonlyArray<AreaCode>, context: Context): ReadonlyArray<number> {
  return codes.flatMap((code) => {
    const latest = context.latestByArea.get(code);

    return latest && !latest.isStale ? [latest.value] : [];
  });
}

function computeAggregateValue(
  groupCode: AreaCode | undefined,
  country: Area,
  context: Context,
  key: "regionCode" | "incomeCode",
): number | undefined {
  if (!groupCode) return undefined;

  const officialValue = context.latestByArea.get(groupCode)?.value;
  if (officialValue !== undefined) return officialValue;

  const members = context.countries.filter((member) => member[key] === country[key]);

  return median(
    collectValues(
      members.map((member) => member.code),
      context,
    ),
  );
}

function countNeighborsBehind(
  value: number,
  neighborValues: ReadonlyArray<number>,
  context: Context,
): number | undefined {
  const { direction } = context.indicator;
  if (direction === "neutral") return undefined;

  return neighborValues.filter((neighborValue) => isBetter(value, neighborValue, direction)).length;
}

function isRecord(
  series: ReadonlyArray<Observation>,
  latest: LatestValue,
  indicator: Indicator,
): boolean {
  if (indicator.direction === "neutral" || series.length < 2) return false;

  return series.every(
    (observation) =>
      observation.year === latest.year ||
      isBetter(latest.value, observation.value, indicator.direction),
  );
}

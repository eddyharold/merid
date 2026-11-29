import type { IndicatorRanking, RankingRow } from "@merid/application";
import type { Unit } from "@merid/domain";

import { formatChange, formatValue, joinValue } from "@/lib/format";
import type { FormattedChange } from "@/lib/format";

const BAR_WIDTH = 38;
const BAR_STEP = 42;
const PLOT_HEIGHT = 124;
const PLOT_BASE = 170;
const AXIS_TICKS = 5;
const GAIN_ROWS = 6;

export type RankingViewLabels = {
  unitLabels: Record<Unit, string>;
  pointsLabel: string;
  countryName: (iso2: string | undefined, fallback: string) => string;
};

export type RankingRowView = {
  key: string;
  rank: number;
  iso2: string | undefined;
  name: string;
  region: string;
  regionCode: string;
  incomeCode: string;
  value: string;
  rawValue: number;
  year: number;
  isNewData: boolean;
  change1y: FormattedChange | undefined;
  change5y: FormattedChange | undefined;
  change10y: FormattedChange | undefined;
  progress: number;
};

export type GainView = {
  key: string;
  iso2: string | undefined;
  name: string;
  change: FormattedChange;
};

export type DistributionView = {
  width: number;
  height: number;
  bins: ReadonlyArray<{ x: number; y: number; height: number; count: number }>;
  peak: { x: number; y: number; count: number } | undefined;
  world: { x: number; value: string } | undefined;
  axis: ReadonlyArray<{ percent: number; label: string }>;
};

function favorableProgress(row: RankingRow, direction: string): number {
  const change = row.change10y?.value;
  if (change === undefined || direction === "neutral") return 0;

  return direction === "higher_better" ? change : -change;
}

export function buildRankingRows(
  ranking: IndicatorRanking,
  locale: string,
  labels: RankingViewLabels,
): RankingRowView[] {
  const { indicator } = ranking;
  const change = (value: RankingRow["change1y"]) =>
    value && formatChange(value, indicator.direction, indicator.unit, locale, labels.pointsLabel);

  return ranking.rows.map((row) => ({
    key: row.country.code,
    rank: row.rank,
    iso2: row.country.iso2,
    name: labels.countryName(row.country.iso2, row.country.name),
    region: row.regionName ?? "",
    regionCode: row.regionCode ?? "",
    incomeCode: row.incomeCode ?? "",
    value: joinValue(
      formatValue(row.value, indicator.unit, indicator.decimals, locale, labels.unitLabels),
    ),
    rawValue: row.value,
    year: row.year,
    isNewData: row.isNewData,
    change1y: change(row.change1y),
    change5y: change(row.change5y),
    change10y: change(row.change10y),
    progress: favorableProgress(row, indicator.direction),
  }));
}

export function buildGains(
  ranking: IndicatorRanking,
  period: "change5y" | "change10y",
  locale: string,
  labels: RankingViewLabels,
): GainView[] {
  const { indicator } = ranking;

  return ranking.rows
    .flatMap((row) => {
      const value = row[period];
      if (!value) return [];
      const favorable = indicator.direction === "higher_better" ? value.value : -value.value;
      if (indicator.direction === "neutral" || favorable <= 0) return [];

      return [{ row, value, favorable }];
    })
    .toSorted((left, right) => right.favorable - left.favorable)
    .slice(0, GAIN_ROWS)
    .map(({ row, value }) => ({
      key: row.country.code,
      iso2: row.country.iso2,
      name: labels.countryName(row.country.iso2, row.country.name),
      change: formatChange(value, indicator.direction, indicator.unit, locale, labels.pointsLabel),
    }));
}

export function buildDistribution(
  ranking: IndicatorRanking,
  locale: string,
  labels: RankingViewLabels,
): DistributionView | undefined {
  const { distribution, indicator } = ranking;
  if (!distribution) return undefined;

  const width = distribution.counts.length * BAR_STEP;
  const peakCount = Math.max(...distribution.counts, 1);
  const bins = distribution.counts.map((count, index) => {
    const height = (count / peakCount) * PLOT_HEIGHT;

    return { x: index * BAR_STEP + 2, y: PLOT_BASE - height, height, count };
  });
  const peakIndex = distribution.counts.indexOf(peakCount);
  const peakBin = bins[peakIndex];
  const span = distribution.max - distribution.min || 1;
  const format = (value: number) =>
    joinValue(formatValue(value, indicator.unit, indicator.decimals, locale, labels.unitLabels));
  const worldValue = distribution.worldValue;

  return {
    width,
    height: PLOT_BASE,
    bins,
    peak: peakBin && { x: peakBin.x + BAR_WIDTH / 2, y: peakBin.y, count: peakCount },
    world:
      worldValue === undefined
        ? undefined
        : {
            x: Math.min(Math.max(((worldValue - distribution.min) / span) * width, 0), width),
            value: format(worldValue),
          },
    axis: Array.from({ length: AXIS_TICKS }, (_, index) => ({
      percent: (index / (AXIS_TICKS - 1)) * 100,
      label: format(distribution.min + (span * index) / (AXIS_TICKS - 1)),
    })),
  };
}

export { BAR_WIDTH };

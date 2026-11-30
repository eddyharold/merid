import "server-only";

import type {
  CountryProfile,
  IndicatorRanking,
  NewsFeed,
  NewsFeedItem,
  ProfileIndicator,
} from "@merid/application";
import { INDICATORS } from "@merid/domain";
import type { Indicator } from "@merid/domain";

import { loadCountryProfile, loadIndicatorRanking, loadNewsFeed } from "@/lib/container";
import type { SeriesPoint } from "@/lib/chart";

export type NewsDetail = {
  feed: NewsFeed;
  entry: NewsFeedItem;
  indicator: Indicator;
  profile: CountryProfile | undefined;
  own: ProfileIndicator | undefined;
  ranking: IndicatorRanking | undefined;
  related: ReadonlyArray<NewsFeedItem>;
};

const RELATED_COUNT = 4;

export async function loadNewsDetail(id: string): Promise<NewsDetail | undefined> {
  const feed = await loadNewsFeed();
  const entry = feed?.items.find((candidate) => candidate.item.id === id);
  if (!feed || !entry) return undefined;

  const indicator = INDICATORS.find((candidate) => candidate.id === entry.item.indicatorId);
  if (!indicator) return undefined;

  const [profile, ranking] = await Promise.all([
    entry.item.areaCode ? loadCountryProfile(entry.item.areaCode) : undefined,
    loadIndicatorRanking(indicator.id),
  ]);
  const related = feed.items
    .filter(
      (candidate) =>
        candidate.item.id !== id &&
        (entry.item.areaCode
          ? candidate.item.areaCode === entry.item.areaCode
          : candidate.item.indicatorId === entry.item.indicatorId),
    )
    .slice(0, RELATED_COUNT);

  return {
    feed,
    entry,
    indicator,
    profile,
    ranking,
    related,
    own: profile?.indicators.find((candidate) => candidate.indicatorId === indicator.id),
  };
}

export type NewsChart = {
  width: number;
  height: number;
  plotWidth: number;
  line: string;
  area: string;
  ticks: ReadonlyArray<{ y: number; label: string }>;
  years: ReadonlyArray<{ x: number; label: string }>;
  end: { x: number; y: number };
  targetY: number | undefined;
};

const DEFAULT_PADDING = { top: 12, bottom: 32 } as const;
const TICK_COUNT = 5;
const YEAR_COUNT = 5;

export function buildNewsChart(
  series: ReadonlyArray<SeriesPoint>,
  target: number | undefined,
  locale: string,
  size: {
    width: number;
    height: number;
    plotWidth: number;
    padding?: { top: number; bottom: number };
  },
): NewsChart | undefined {
  const last = series.at(-1);
  if (!last || series.length < 2) return undefined;

  const values = [...series.map(([, value]) => value), ...(target === undefined ? [] : [target])];
  const rawLow = Math.min(...values);
  const rawHigh = Math.max(...values);
  const margin = (rawHigh - rawLow || Math.abs(rawHigh) || 1) * 0.08;
  const low = rawLow - margin;
  const high = rawHigh + margin;
  const padding = size.padding ?? DEFAULT_PADDING;
  const plotHeight = size.height - padding.top - padding.bottom;
  const x = (index: number) => (index * size.plotWidth) / (series.length - 1);
  const y = (value: number) => padding.top + (1 - (value - low) / (high - low)) * plotHeight;
  const line = series
    .map(
      ([, value], index) =>
        `${index === 0 ? "M" : "L"}${x(index).toFixed(1)} ${y(value).toFixed(1)}`,
    )
    .join(" ");
  const baseline = size.height - padding.bottom;
  const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 1, notation: "compact" });
  const step = Math.max(1, Math.floor((series.length - 1) / (YEAR_COUNT - 1)));
  const years = series
    .map(([year], index) => ({ x: x(index), label: String(year), index }))
    .filter(({ index }) => index % step === 0 || index === series.length - 1)
    .filter(({ index }) => index === series.length - 1 || series.length - 1 - index >= step / 2);

  return {
    width: size.width,
    height: size.height,
    plotWidth: size.plotWidth,
    line,
    area: `${line} L${x(series.length - 1).toFixed(1)} ${baseline} L0 ${baseline} Z`,
    ticks: Array.from({ length: TICK_COUNT }, (_, index) => {
      const value = low + ((high - low) * index) / (TICK_COUNT - 1);

      return { y: y(value), label: format.format(value) };
    }),
    years: years.map(({ x: left, label }) => ({ x: left, label })),
    end: { x: x(series.length - 1), y: y(last[1]) },
    targetY: target === undefined ? undefined : y(target),
  };
}

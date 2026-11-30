import type { CountryProfile, ProfileIndicator } from "@merid/application";
import type { ThemeId, Unit } from "@merid/domain";

import { formatChange, formatValue, joinValue, toMessageKey } from "@/lib/format";
import type { FormattedChange, FormattedValue } from "@/lib/format";
import { buildCountryCharts } from "@/lib/country-chart";
import type { CountryChartView } from "@/lib/country-chart";

export const KEY_INDICATOR_IDS = [
  "NY.GDP.PCAP.PP.CD",
  "SP.DYN.LE00.IN",
  "SP.POP.TOTL",
  "SL.UEM.TOTL.ZS",
] as const;
const KEY_COUNT = 4;
const PERCENT = 100;

export type CountryViewLabels = {
  unitLabels: Record<Unit, string>;
  pointsLabel: string;
  indicatorName: (key: string) => string;
  describeChart: (values: {
    indicator: string;
    from: number;
    to: number;
    start: string;
    end: string;
    futureFrom: number;
    futureTo: number;
  }) => string;
  ofTotal: (values: { total: number }) => string;
  dataYear: (year: number) => string;
  worldLabel: string;
  countryLabel: string;
  regionLabel: string;
  incomeLabel: string;
};

export type KeyView = {
  id: string;
  name: string;
  value: FormattedValue;
  change: FormattedChange | undefined;
  rank: number | undefined;
  total: number | undefined;
  totalText: string;
  yearText: string;
  inStrip: boolean;
  charts: CountryChartView[];
  comparison: ReadonlyArray<{ label: string; value: string; percent: number; isCountry: boolean }>;
};

export type IndicatorRowView = {
  id: string;
  name: string;
  themeId: ThemeId;
  yearText: string;
  value: FormattedValue;
  rank: number | undefined;
  rankRatio: number;
  change1y: FormattedChange | undefined;
  change5y: FormattedChange | undefined;
  change10y: FormattedChange | undefined;
  isStale: boolean;
  isBetter: boolean | undefined;
  ahead: number | undefined;
  href: string;
};

function beatsWorld(indicator: ProfileIndicator): boolean | undefined {
  const world = indicator.groups.world;
  if (world === undefined || indicator.direction === "neutral" || indicator.isStale) {
    return undefined;
  }

  return indicator.direction === "higher_better"
    ? indicator.value > world
    : indicator.value < world;
}

function aheadOf(indicator: ProfileIndicator): number | undefined {
  if (indicator.direction === "neutral" || indicator.isStale) return undefined;
  if (indicator.rank === undefined || !indicator.rankTotal) return undefined;

  return ((indicator.rankTotal - indicator.rank) / indicator.rankTotal) * PERCENT;
}

function changeOf(
  indicator: ProfileIndicator,
  value: ProfileIndicator["change1y"],
  locale: string,
  pointsLabel: string,
) {
  return value && formatChange(value, indicator.direction, indicator.unit, locale, pointsLabel);
}

export function buildKeyViews(
  profile: CountryProfile,
  countryName: string,
  locale: string,
  labels: CountryViewLabels,
): KeyView[] {
  const byId = new Map<string, ProfileIndicator>(
    profile.indicators.map((indicator) => [indicator.indicatorId, indicator]),
  );
  const preferred = KEY_INDICATOR_IDS.flatMap((id) => byId.get(id) ?? []);
  const chosen = [
    ...preferred,
    ...profile.indicators.filter((indicator) => !preferred.includes(indicator)),
  ];

  return chosen.map((indicator, position) => {
    const name = labels.indicatorName(toMessageKey(indicator.indicatorId));
    const format = (value: number) =>
      joinValue(formatValue(value, indicator.unit, indicator.decimals, locale, labels.unitLabels));
    const candidates = [
      { label: countryName, value: indicator.value, isCountry: true },
      { label: labels.regionLabel, value: indicator.groups.region, isCountry: false },
      { label: labels.incomeLabel, value: indicator.groups.income, isCountry: false },
      { label: labels.worldLabel, value: indicator.groups.world, isCountry: false },
    ].flatMap((row) => (row.value === undefined ? [] : [{ ...row, value: row.value }]));
    const peak = Math.max(...candidates.map((row) => Math.abs(row.value)), 1);

    return {
      id: indicator.indicatorId,
      name,
      value: formatValue(
        indicator.value,
        indicator.unit,
        indicator.decimals,
        locale,
        labels.unitLabels,
      ),
      change: changeOf(indicator, indicator.change10y, locale, labels.pointsLabel),
      rank: indicator.rank,
      total: indicator.rankTotal,
      totalText: indicator.rankTotal ? labels.ofTotal({ total: indicator.rankTotal }) : "",
      yearText: labels.dataYear(indicator.year),
      inStrip: position < KEY_COUNT,
      charts: buildCountryCharts({
        series: indicator.series,
        unit: indicator.unit,
        direction: indicator.direction,
        decimals: indicator.decimals,
        locale,
        unitLabels: labels.unitLabels,
        pointsLabel: labels.pointsLabel,
        describe: (values) => labels.describeChart({ indicator: name, ...values }),
      }),
      comparison: candidates.map((row) => ({
        label: row.label,
        value: format(row.value),
        percent: (Math.abs(row.value) / peak) * 100,
        isCountry: row.isCountry,
      })),
    };
  });
}

export function buildIndicatorRows(
  profile: CountryProfile,
  locale: string,
  labels: CountryViewLabels,
): IndicatorRowView[] {
  return profile.indicators.map((indicator) => ({
    id: indicator.indicatorId,
    name: labels.indicatorName(toMessageKey(indicator.indicatorId)),
    themeId: indicator.themeId,
    yearText: String(indicator.year),
    value: formatValue(
      indicator.value,
      indicator.unit,
      indicator.decimals,
      locale,
      labels.unitLabels,
    ),
    rank: indicator.rank,
    rankRatio:
      indicator.rank !== undefined && indicator.rankTotal
        ? indicator.rank / indicator.rankTotal
        : Number.POSITIVE_INFINITY,
    change1y: changeOf(indicator, indicator.change1y, locale, labels.pointsLabel),
    change5y: changeOf(indicator, indicator.change5y, locale, labels.pointsLabel),
    change10y: changeOf(indicator, indicator.change10y, locale, labels.pointsLabel),
    isStale: indicator.isStale,
    isBetter: beatsWorld(indicator),
    ahead: aheadOf(indicator),
    href: `/classements/${indicator.indicatorId}`,
  }));
}

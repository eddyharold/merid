import type { CountryProfile, NewsFeed } from "@merid/application";
import type { Direction } from "@merid/domain";

import { formatChange, formatValue, joinValue, toMessageKey } from "@/lib/format";
import type { FormattedChange } from "@/lib/format";
import { describeNews } from "@/lib/news-view";
import type { Translator } from "@/lib/translator";
import type { Unit } from "@merid/domain";

// Merid: the indicators shown for every followed country; the first one also draws the card curve.
export const WATCH_INDICATOR_IDS = [
  "SP.DYN.LE00.IN",
  "NY.GDP.PCAP.PP.CD",
  "IT.NET.USER.ZS",
  "EG.ELC.ACCS.ZS",
  "SL.UEM.TOTL.ZS",
  "SH.DYN.MORT",
] as const;
export const CARD_ROW_COUNT = 3;

const SPARK_WIDTH = 384;
const SPARK_HEIGHT = 24;
const SPARK_PADDING = 0.12;
const CURVE_YEARS = 10;

export type WatchIndicatorView = {
  id: string;
  name: string;
  unitLabel: string;
  direction: Direction;
};

export type WatchCellView = {
  text: string;
  withUnit: string;
  numeric: number;
  year: number;
  change: FormattedChange | undefined;
};

export type WatchCountryView = {
  code: string;
  iso2: string | undefined;
  name: string;
  regionName: string;
  cells: Readonly<Record<string, WatchCellView | undefined>>;
  curve: { path: string; range: string; tone: "fav" | "unfav" | "flat"; label: string } | undefined;
  rankText: string;
  similar: ReadonlyArray<{ code: string; iso2: string | undefined; name: string }>;
};

export type WatchFeedItemView = {
  id: string;
  countryCode: string;
  iso2: string | undefined;
  badge: string;
  text: string;
  createdAt: string;
};

type Labels = {
  unitLabels: Record<Unit, string>;
  pointsLabel: string;
  indicatorName: (key: string) => string;
  countryName: (iso2: string | undefined, fallback: string) => string;
  rangeText: (values: { from: string; to: string }) => string;
  curveLabel: (values: {
    name: string;
    from: number;
    to: number;
    start: number;
    end: number;
  }) => string;
  rankText: (values: { rank: number; total: number; indicator: string }) => string;
};

function buildCurvePath(values: ReadonlyArray<number>): string {
  const low = Math.min(...values);
  const high = Math.max(...values);
  const pad = (high - low) * SPARK_PADDING;
  const span = high - low + 2 * pad || 1;

  return values
    .map((value, index) => {
      const x = (index * SPARK_WIDTH) / (values.length - 1);
      const y = 2 + (1 - (value - low + pad) / span) * (SPARK_HEIGHT - 4);

      return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
}

export function buildWatchCountry(
  profile: CountryProfile,
  locale: string,
  labels: Labels,
): WatchCountryView {
  const byId = new Map<string, (typeof profile.indicators)[number]>(
    profile.indicators.map((indicator) => [indicator.indicatorId, indicator]),
  );
  const format = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 1,
    minimumFractionDigits: 1,
  });
  const cells = Object.fromEntries(
    WATCH_INDICATOR_IDS.map((id) => {
      const indicator = byId.get(id);
      if (!indicator) return [id, undefined];
      const formatted = formatValue(
        indicator.value,
        indicator.unit,
        indicator.decimals,
        locale,
        labels.unitLabels,
      );

      return [
        id,
        {
          text: formatted.text,
          withUnit: joinValue(formatted),
          numeric: indicator.value,
          year: indicator.year,
          change:
            indicator.change1y &&
            formatChange(
              indicator.change1y,
              indicator.direction,
              indicator.unit,
              locale,
              labels.pointsLabel,
            ),
        } satisfies WatchCellView,
      ];
    }),
  );
  const lead = byId.get(WATCH_INDICATOR_IDS[0]);
  const series = lead?.series.slice(-(CURVE_YEARS + 1)) ?? [];
  const first = series[0];
  const last = series.at(-1);
  const leadName = labels.indicatorName(toMessageKey(WATCH_INDICATOR_IDS[0]));
  const curve =
    lead && first && last && series.length >= 2
      ? {
          path: buildCurvePath(series.map(([, value]) => value)),
          range: labels.rangeText({ from: format.format(first[1]), to: format.format(last[1]) }),
          tone: last[1] >= first[1] ? ("fav" as const) : ("unfav" as const),
          label: labels.curveLabel({
            name: leadName,
            from: first[1],
            to: last[1],
            start: first[0],
            end: last[0],
          }),
        }
      : undefined;

  return {
    code: profile.country.code,
    iso2: profile.country.iso2,
    name: labels.countryName(profile.country.iso2, profile.country.name),
    regionName: profile.regionName ?? "",
    cells,
    curve,
    rankText:
      lead?.rank && lead.rankTotal
        ? labels.rankText({ rank: lead.rank, total: lead.rankTotal, indicator: leadName })
        : "",
    similar: profile.similar.map(({ country }) => ({
      code: country.code,
      iso2: country.iso2,
      name: labels.countryName(country.iso2, country.name),
    })),
  };
}

export function buildWatchFeed(
  t: Translator,
  locale: string,
  unitLabels: Record<Unit, string>,
  feed: NewsFeed,
): WatchFeedItemView[] {
  return feed.items.flatMap((entry) => {
    if (!entry.country) return [];
    const { badge, text } = describeNews(t, locale, unitLabels, entry);

    return [
      {
        id: entry.item.id,
        countryCode: entry.country.code,
        iso2: entry.country.iso2,
        badge,
        text,
        createdAt: entry.item.createdAt,
      },
    ];
  });
}

import type { Change, CountryProfile, NewsFeed, NewsFeedItem } from "@merid/application";
import { INDICATORS } from "@merid/domain";
import type { Indicator, ThemeId } from "@merid/domain";

import { loadCountryProfile } from "@/lib/container";
import { formatChange, formatValue, joinValue, toMessageKey } from "@/lib/format";
import type { Tone, TrendDirection } from "@/lib/format";
import { buildCountryNamer, buildUnitLabels } from "@/lib/labels";
import type { Translator } from "@/lib/translator";

export type NewsChip = { text: string; tone: Tone | "none"; direction: TrendDirection | undefined };

export type NewsCardRow = {
  label: string;
  value: string;
  iso2?: string | undefined;
  chip?: NewsChip | undefined;
};

export type NewsCardView = {
  id: string;
  type: string;
  themeId: ThemeId | undefined;
  theme: string;
  iso2: string | undefined;
  countryCode: string | undefined;
  isWorld: boolean;
  title: string;
  rows: ReadonlyArray<NewsCardRow>;
  isNew: boolean;
  date: string;
};

const UP_DOWN: Record<"up" | "down", TrendDirection> = { up: "up", down: "down" };

function numberParam(item: NewsFeedItem["item"], key: string): number | undefined {
  const raw = item.params[key];

  return typeof raw === "number" ? raw : undefined;
}

export async function buildNewsCards(
  t: Translator,
  locale: string,
  feed: NewsFeed,
): Promise<NewsCardView[]> {
  const unitLabels = buildUnitLabels(t);
  const countryName = buildCountryNamer(locale);
  const dateFormat = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" });
  const latest = feed.items.reduce(
    (max, entry) => (entry.item.createdAt > max ? entry.item.createdAt : max),
    "",
  );

  const profiles = new Map<string, Promise<CountryProfile | undefined>>();
  const profileOf = (code: string | undefined) => {
    if (!code) return Promise.resolve(undefined);
    const known = profiles.get(code);
    if (known) return known;
    const loaded = loadCountryProfile(code);
    profiles.set(code, loaded);

    return loaded;
  };
  const ordinal = (n: number) => t("newsCard.ordinal", { n });

  return Promise.all(
    feed.items.map(async (entry): Promise<NewsCardView> => {
      const { item } = entry;
      const indicator: Indicator | undefined = INDICATORS.find(
        (candidate) => candidate.id === item.indicatorId,
      );
      const profile = await profileOf(item.areaCode);
      const own = profile?.indicators.find(
        (candidate) => candidate.indicatorId === item.indicatorId,
      );
      const neighborCode =
        typeof item.params.neighborCode === "string" ? item.params.neighborCode : undefined;
      const neighborProfile = await profileOf(neighborCode);
      const neighbor = neighborProfile?.indicators.find(
        (candidate) => candidate.indicatorId === item.indicatorId,
      );

      const format = (value: number) =>
        indicator
          ? joinValue(formatValue(value, indicator.unit, indicator.decimals, locale, unitLabels))
          : String(value);
      const chipOf = (change: Change | undefined): NewsChip | undefined => {
        if (!change || !indicator) return undefined;
        const formatted = formatChange(
          change,
          indicator.direction,
          indicator.unit,
          locale,
          t("trend.points"),
        );

        return { text: formatted.text, tone: formatted.tone, direction: formatted.direction };
      };
      const valueRow = (): NewsCardRow[] =>
        own
          ? [
              {
                label: t("newsCard.value", { year: own.year }),
                value: format(own.value),
                chip: chipOf(own.change1y),
              },
            ]
          : [];

      const name = entry.country ? countryName(entry.country.iso2, entry.country.name) : "";
      const neighborName =
        neighborProfile && neighborName_(neighborProfile, countryName, entry.neighborName);
      const rows = ((): NewsCardRow[] => {
        switch (item.type) {
          case "rank_change": {
            const places = numberParam(item, "places") ?? 0;
            const direction = item.params.direction === "down" ? "down" : "up";

            return [
              {
                label: t("newsCard.rank"),
                value: ordinal(numberParam(item, "rank") ?? 0),
                chip: {
                  text: String(places),
                  tone: direction === "up" ? "fav" : "unfav",
                  direction: UP_DOWN[direction],
                },
              },
              ...valueRow(),
            ];
          }
          case "record":
            return own
              ? [
                  {
                    label: t("newsCard.newRecord"),
                    value: format(numberParam(item, "value") ?? own.value),
                    chip: chipOf(own.change1y),
                  },
                  ...(own.rank === undefined
                    ? []
                    : [{ label: t("newsCard.rank"), value: ordinal(own.rank) }]),
                ]
              : [];
          case "milestone": {
            const threshold = numberParam(item, "threshold");
            const top = numberParam(item, "top");

            return [
              {
                label: t("newsCard.threshold"),
                value: top === undefined ? format(threshold ?? 0) : t("newsCard.top", { top }),
                chip: { text: t("newsCard.crossed"), tone: "flat", direction: undefined },
              },
              ...valueRow(),
            ];
          }
          case "neighbor_overtake":
            return [
              ...(own
                ? [
                    {
                      label: name,
                      iso2: entry.country?.iso2,
                      value: format(own.value),
                      chip: chipOf(own.change1y),
                    },
                  ]
                : []),
              ...(neighbor && neighborProfile
                ? [
                    {
                      label: neighborName ?? "",
                      iso2: neighborProfile.country.iso2,
                      value: format(neighbor.value),
                      chip: chipOf(neighbor.change1y),
                    },
                  ]
                : []),
            ];
          case "regional_lead":
            return [{ label: t("newsCard.regionRank"), value: ordinal(1) }, ...valueRow()];
          case "revision": {
            const oldValue = numberParam(item, "oldValue") ?? 0;
            const newValue = numberParam(item, "newValue") ?? 0;
            const delta = newValue - oldValue;

            return [
              { label: t("newsCard.before"), value: format(oldValue) },
              {
                label: t("newsCard.after"),
                value: format(newValue),
                chip: {
                  text: format(Math.abs(delta)),
                  tone: "flat",
                  direction: delta > 0 ? "up" : delta < 0 ? "down" : undefined,
                },
              },
            ];
          }
          case "new_data":
            return [
              {
                label: t("newsCard.updated"),
                value: String(numberParam(item, "countries") ?? 0),
                chip: { text: String(item.year), tone: "flat", direction: undefined },
              },
            ];
        }
      })();

      const threshold = numberParam(item, "threshold");

      return {
        id: item.id,
        type: item.type,
        themeId: indicator?.themeId,
        theme: indicator ? t(`themes.${indicator.themeId}`) : "",
        iso2: entry.country?.iso2,
        countryCode: entry.country?.code,
        isWorld: entry.country === undefined,
        title: t(`news.title.${item.type}`, {
          country: name,
          indicator: t(`indicators.${toMessageKey(item.indicatorId)}`),
          direction: String(item.params.direction ?? ""),
          places: numberParam(item, "places") ?? 0,
          neighbor: neighborName ?? entry.neighborName ?? "",
          region: entry.regionName ?? "",
          countries: numberParam(item, "countries") ?? 0,
          kind: String(item.params.kind ?? ""),
          top: numberParam(item, "top") ?? 0,
          threshold: threshold === undefined ? "" : format(threshold),
          year: item.year,
        }),
        rows,
        isNew: item.createdAt === latest,
        date: dateFormat.format(new Date(item.createdAt)),
      };
    }),
  );
}

function neighborName_(
  profile: CountryProfile,
  countryName: (iso2: string | undefined, fallback: string) => string,
  fallback: string | undefined,
): string {
  return countryName(profile.country.iso2, fallback ?? profile.country.name);
}

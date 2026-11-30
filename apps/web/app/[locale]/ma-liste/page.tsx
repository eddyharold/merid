import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { wrapClass } from "@/components/button-classes";
import { PageShell } from "@/components/page-shell";
import { WatchlistView } from "@/components/watchlist-view";
import { routing } from "@/i18n/routing";
import {
  loadCountriesOverview,
  loadCountryCodes,
  loadCountryProfile,
  loadIndicatorsOverview,
  loadNewsFeed,
} from "@/lib/container";
import { toMessageKey } from "@/lib/format";
import { buildCountryNamer, buildTrendLabels, buildUnitLabels } from "@/lib/labels";
import { WATCH_INDICATOR_IDS, buildWatchCountry, buildWatchFeed } from "@/lib/watchlist-view";
import type { WatchIndicatorView } from "@/lib/watchlist-view";

const STARTER_COUNT = 8;
const POPULATION_ID = "SP.POP.TOTL";
const MAX_COUNTRIES = 12;
const COMPARE_LIMIT = 4;

export default async function WatchlistPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, overview, indicatorsOverview, feed, codes] = await Promise.all([
    getTranslations(),
    loadCountriesOverview(),
    loadIndicatorsOverview(),
    loadNewsFeed(),
    loadCountryCodes(),
  ]);

  if (!overview || !indicatorsOverview) {
    return (
      <PageShell locale={locale}>
        <p className={`${wrapClass} py-24 text-center text-foreground-3`}>{t("home.empty")}</p>
      </PageShell>
    );
  }

  const countryName = buildCountryNamer(locale);
  const unitLabels = buildUnitLabels(t);
  const profiles = await Promise.all(codes.map((code) => loadCountryProfile(code)));
  const countries = profiles
    .flatMap((profile) =>
      profile
        ? [
            buildWatchCountry(profile, locale, {
              unitLabels,
              pointsLabel: t("trend.points"),
              indicatorName: (key) => t(`indicators.${key}`),
              countryName,
              rangeText: ({ from, to }) => t("watchlistPage.range", { from, to }),
              curveLabel: ({ name, start, end }) =>
                t("watchlistPage.curveTitle", { indicator: name, start, end }),
              rankText: ({ rank, total, indicator }) =>
                t("watchlistPage.rank", {
                  rank: t("watchlistPage.ordinal", { rank }),
                  total,
                  indicator,
                }),
            }),
          ]
        : [],
    )
    .toSorted((left, right) => left.name.localeCompare(right.name, locale));
  const indicators: WatchIndicatorView[] = WATCH_INDICATOR_IDS.flatMap((id) => {
    const row = indicatorsOverview.indicators.find((candidate) => candidate.indicatorId === id);

    return row
      ? [
          {
            id,
            name: t(`indicators.${toMessageKey(id)}`),
            unitLabel: unitLabels[row.unit],
            direction: row.direction,
          },
        ]
      : [];
  });
  const starters = overview.countries
    .toSorted(
      (left, right) => (right.values[POPULATION_ID] ?? 0) - (left.values[POPULATION_ID] ?? 0),
    )
    .slice(0, STARTER_COUNT)
    .map((summary) => ({
      code: summary.country.code,
      iso2: summary.country.iso2,
      name: countryName(summary.country.iso2, summary.country.name),
    }));
  const plural = (key: string, max: number) =>
    Object.fromEntries(
      Array.from({ length: max }, (_, index) => [String(index + 1), t(key, { count: index + 1 })]),
    );

  return (
    <PageShell locale={locale}>
      <section className="pt-8">
        <div className={wrapClass}>
          <Suspense>
            <WatchlistView
              locale={locale}
              countries={countries}
              indicators={indicators}
              feed={feed ? buildWatchFeed(t, locale, unitLabels, feed) : []}
              starters={starters}
              trendLabels={buildTrendLabels(t)}
              labels={{
                title: t("watchlistPage.title"),
                saved: t("watchlistPage.saved"),
                none: t("watchlistPage.none"),
                countryCount: plural("watchlistPage.countryCount", MAX_COUNTRIES),
                indicatorCount: t("watchlistPage.indicatorCount", { count: indicators.length }),
                add: t("watchlistPage.add"),
                searchPlaceholder: t("watchlistPage.findCountry"),
                searchLabel: t("watchlistPage.add"),
                resultsLabel: t("watchlistPage.resultsLabel"),
                resultsCount: plural("watchlistPage.resultsCount", 6),
                enterToAdd: t("watchlistPage.enterToAdd"),
                escape: t("watchlistPage.escape"),
                alreadyFollowed: t("watchlistPage.alreadyFollowed"),
                compare: plural("watchlistPage.compare", COMPARE_LIMIT),
                emptyTitle: t("watchlistPage.emptyTitle"),
                emptyText: t("watchlistPage.emptyText"),
                findCountry: t("watchlistPage.findCountry"),
                startWith: t("watchlistPage.startWith"),
                viewProfile: t("watchlistPage.viewProfile"),
                remove: t.raw("watchlistPage.remove") as string,
                addMoreTitle: t.raw("watchlistPage.addMoreTitle") as string,
                suggestions: t.raw("watchlistPage.suggestions") as string,
                tableTitle: t("watchlistPage.tableTitle"),
                tableFirstColumn: t("watchlistPage.tableFirstColumn"),
                tableLabel: t("watchlistPage.tableLabel"),
                feedTitle: t("watchlistPage.feedTitle"),
                feedSince: t.raw("watchlistPage.feedSince") as string,
                feedFirst: t("watchlistPage.feedFirst"),
                feedCountOne: t.raw("watchlistPage.feedCountOne") as string,
                feedCountOther: t.raw("watchlistPage.feedCountOther") as string,
                feedAll: t("watchlistPage.feedAll"),
                feedCalmTitle: t("watchlistPage.feedCalmTitle"),
                feedCalmText: t("watchlistPage.feedCalmText"),
                feedCalmMeta: t("watchlistPage.feedCalmMeta"),
                feedNoneTitle: t("watchlistPage.feedNoneTitle"),
                feedNoneText: t("watchlistPage.feedNoneText"),
                nextTitle: t("watchlistPage.nextTitle"),
                nextText: t("watchlistPage.nextText"),
                days: t("watchlistPage.days"),
                hours: t("watchlistPage.hours"),
                minutes: t("watchlistPage.minutes"),
                nextAria: t.raw("watchlistPage.nextAria") as string,
                localTitle: t("watchlistPage.localTitle"),
                localText: t("watchlistPage.localText"),
                copyLink: t("watchlistPage.copyLink"),
                copied: t("watchlistPage.copied"),
              }}
            />
          </Suspense>
        </div>
      </section>
    </PageShell>
  );
}

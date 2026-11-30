import { ChevronRight } from "lucide-react";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import type { IndicatorRanking } from "@merid/application";
import { THEME_IDS } from "@merid/domain";
import type { ThemeId } from "@merid/domain";

import { wrapClass } from "@/components/button-classes";
import { Flag } from "@/components/flag";
import { PageShell } from "@/components/page-shell";
import { Separator } from "@/components/separator";
import { ThemeIcon } from "@/components/theme-icon";
import { ThemeIndicatorCard } from "@/components/theme-indicator-card";
import type { ThemeIndicatorView } from "@/components/theme-indicator-card";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { buildChart } from "@/lib/chart";
import { loadIndicatorRanking, loadIndicatorsOverview, loadNewsFeed } from "@/lib/container";
import { formatChange, formatValue, joinValue, toMessageKey } from "@/lib/format";
import { buildCountryNamer, buildTrendLabels, buildUnitLabels } from "@/lib/labels";
import { describeNews } from "@/lib/news-view";
import { buildRankingRows } from "@/lib/ranking-view";

type Params = { locale: string; theme: string };

const LIST_ROWS = 5;
const GAIN_ROWS = 3;
const NEWS_ROWS = 4;
const cardClass = "rounded-lg border border-border bg-surface p-5";

function isThemeId(value: string): value is ThemeId {
  return (THEME_IDS as ReadonlyArray<string>).includes(value);
}

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => THEME_IDS.map((theme) => ({ locale, theme })));
}

function topGains(ranking: IndicatorRanking) {
  const sign = ranking.indicator.direction === "lower_better" ? -1 : 1;

  return ranking.rows
    .flatMap((row) => (row.change10y ? [{ row, change: row.change10y }] : []))
    .toSorted((left, right) => sign * (right.change.value - left.change.value))
    .slice(0, GAIN_ROWS);
}

export default async function ThemePage({ params }: { params: Promise<Params> }) {
  const { locale, theme } = await params;
  if (!hasLocale(routing.locales, locale) || !isThemeId(theme)) notFound();
  setRequestLocale(locale);

  const [t, overview, feed] = await Promise.all([
    getTranslations(),
    loadIndicatorsOverview(),
    loadNewsFeed(),
  ]);

  if (!overview) {
    return (
      <PageShell locale={locale}>
        <p className={`${wrapClass} py-24 text-center text-foreground-3`}>{t("home.empty")}</p>
      </PageShell>
    );
  }

  const members = overview.indicators.filter((row) => row.themeId === theme);
  const rankings = await Promise.all(members.map((row) => loadIndicatorRanking(row.indicatorId)));
  const unitLabels = buildUnitLabels(t);
  const trendLabels = buildTrendLabels(t);
  const countryName = buildCountryNamer(locale);
  const labels = { unitLabels, pointsLabel: t("trend.points"), countryName };
  const number = new Intl.NumberFormat(locale);

  const views = members.flatMap((row, index): ThemeIndicatorView[] => {
    const ranking = rankings[index];
    if (!ranking) return [];

    const { indicator } = ranking;
    const name = t(`indicators.${toMessageKey(indicator.id)}`);
    const format = (value: number) =>
      joinValue(formatValue(value, indicator.unit, indicator.decimals, locale, unitLabels));
    const ranked = buildRankingRows(ranking, locale, labels);
    const toLine = (item: (typeof ranked)[number]) => ({
      key: item.key,
      iso2: item.iso2,
      name: item.name,
      value: item.value,
    });
    const first = row.series[0];
    const last = row.series.at(-1);
    const bottom = ranked.slice(-LIST_ROWS);
    const gainsKey =
      indicator.direction === "neutral"
        ? "gainsNeutral"
        : indicator.direction === "lower_better"
          ? "gainsLower"
          : "gains";

    return [
      {
        id: toMessageKey(indicator.id),
        name,
        href: `/classements/${indicator.id}`,
        world: row.worldValue === undefined ? "n.d." : format(row.worldValue),
        change:
          row.change10y &&
          formatChange(row.change10y, row.direction, row.unit, locale, t("trend.points")),
        facts: [
          t("themePage.overTenYears"),
          t("themePage.worldAverage", { year: row.year ?? "" }),
          t("themePage.ranked", { count: ranking.countryCount }),
          t(`themePage.sense.${indicator.direction}`),
        ],
        chart: buildChart(row.series, locale),
        chartAlt:
          first && last
            ? t("themePage.chartAlt", {
                name,
                from: first[0],
                to: last[0],
                start: format(first[1]),
                end: format(last[1]),
              })
            : name,
        worldMark: t("themePage.worldMark", {
          value: row.worldValue === undefined ? "n.d." : format(row.worldValue),
          year: row.year ?? "",
        }),
        top: ranked.slice(0, LIST_ROWS).map(toLine),
        topRanks: t("themePage.ranks", { from: 1, to: Math.min(LIST_ROWS, ranked.length) }),
        bottom: bottom.map(toLine),
        bottomRanks: t("themePage.ranks", {
          from: Math.max(ranked.length - LIST_ROWS + 1, 1),
          to: ranked.length,
        }),
        gains: topGains(ranking).map(({ row: country, change }) => ({
          key: country.country.code,
          iso2: country.country.iso2,
          name: countryName(country.country.iso2, country.country.name),
          change: formatChange(
            change,
            indicator.direction,
            indicator.unit,
            locale,
            t("trend.points"),
          ),
        })),
        gainsTitle: t(`themePage.${gainsKey}`),
      },
    ];
  });

  const themeIndicators = new Set<string>(members.map((row) => row.indicatorId));
  const themeNews = (feed?.items ?? [])
    .filter(({ item }) => themeIndicators.has(item.indicatorId))
    .slice(0, NEWS_ROWS)
    .map(({ item, country, neighborName, regionName, unit, decimals }) => ({
      id: item.id,
      iso2: country?.iso2,
      when: new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }).format(
        new Date(item.createdAt),
      ),
      ...describeNews(t, locale, unitLabels, { item, unit, decimals, neighborName, regionName }),
    }));

  const dates = members.flatMap((row) => (row.year === undefined ? [] : [row.year]));
  const lastYear = dates.length > 0 ? Math.max(...dates) : "";
  const updated = new Intl.DateTimeFormat(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(overview.generatedAt));
  const themeName = t(`themes.${theme}`);
  const others = THEME_IDS.filter((id) => id !== theme).map((id) => ({
    id,
    name: t(`themes.${id}`),
    count: t("themesPage.indicatorCount", {
      count: overview.indicators.filter((row) => row.themeId === id).length,
    }),
  }));
  const meta = [
    t("indicatorsPage.results", { count: members.length }),
    t("themePage.countries", { count: number.format(overview.countryCount) }),
    t("themePage.lastData", { year: lastYear }),
    t("themePage.updated", { date: updated }),
  ];

  return (
    <PageShell locale={locale}>
      <section className="pt-6">
        <div className={`${wrapClass} grid items-start gap-8 lg:grid-cols-theme`}>
          <div className="min-w-0">
            <nav
              className="flex h-6 items-center gap-1.5 text-caption text-foreground-3"
              aria-label={t("themePage.breadcrumb")}
            >
              <Link href="/themes" className="hover:text-foreground">
                {t("themePage.breadcrumb")}
              </Link>

              <ChevronRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
              <span className="text-foreground">{themeName}</span>
            </nav>

            <div className="flex min-h-24 items-center gap-4">
              <span className="flex size-16 flex-none items-center justify-center rounded-xl bg-accent-soft text-accent">
                <ThemeIcon themeId={theme} className="size-7" />
              </span>

              <div className="min-w-0 flex-1">
                <h1 className="text-display font-bold leading-10 tracking-tight">{themeName}</h1>
                <p className="mt-0.5 text-caption text-foreground-2">
                  {t(`themesPage.descriptions.${theme}`)}
                </p>

                <p className="mt-1 flex flex-wrap items-center whitespace-nowrap text-xs font-medium text-foreground-3">
                  {meta.map((part, index) => (
                    <span key={part}>
                      {index > 0 && <Separator />}
                      {part}
                    </span>
                  ))}
                </p>
              </div>

              <Button asChild variant="outline" className="flex-none px-3.5 font-semibold">
                <Link href="/comparer">{t("themePage.compare")}</Link>
              </Button>
            </div>

            <div className="mt-4 flex flex-col gap-4">
              {views.map((view) => (
                <ThemeIndicatorCard
                  key={view.id}
                  view={view}
                  trendLabels={trendLabels}
                  labels={{
                    fullRanking: t("themePage.fullRanking"),
                    top: t("themePage.top"),
                    bottom: t("themePage.bottom"),
                    noGains: t("themePage.noGains"),
                  }}
                />
              ))}
            </div>
          </div>

          <aside className="flex flex-col gap-4 lg:pt-6">
            <div className={cardClass}>
              <div className="flex h-6 items-center justify-between">
                <h2 className="text-base font-semibold">{t("themePage.newsTitle")}</h2>

                <Link href="/actualites" className="text-caption font-semibold text-accent">
                  {t("themePage.newsAll")}
                </Link>
              </div>

              {themeNews.length === 0 && (
                <p className="mt-3 text-caption text-foreground-3">{t("themePage.newsEmpty")}</p>
              )}

              <ul className="mt-3">
                {themeNews.map((entry) => (
                  <li
                    key={entry.id}
                    className="grid min-h-16 grid-cols-[1.5rem_minmax(0,1fr)] items-start gap-x-2.5 border-t border-border py-2.5 first:border-t-0"
                  >
                    <Flag iso2={entry.iso2} className="mt-0.5 w-5" />

                    <div className="min-w-0">
                      <div className="flex h-5.5 items-center gap-1.5 text-xs font-medium text-foreground-3">
                        <span className="rounded-sm bg-muted px-2 py-0.5 font-semibold text-foreground-2">
                          {entry.badge}
                        </span>

                        {entry.when}
                      </div>

                      <p className="mt-1 text-caption">{entry.text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className={cardClass}>
              <h2 className="h-6 text-base font-semibold">{t("themePage.others")}</h2>

              <ul className="mt-2">
                {others.map((other) => (
                  <li key={other.id} className="border-t border-border first:border-t-0">
                    <Link
                      href={`/themes/${other.id}`}
                      className="grid h-10 grid-cols-[1.75rem_minmax(0,1fr)_auto_0.875rem] items-center gap-x-2.5"
                    >
                      <span className="flex size-7 items-center justify-center rounded-md bg-muted text-foreground-2">
                        <ThemeIcon themeId={other.id} className="size-4" />
                      </span>

                      <span className="whitespace-nowrap text-caption font-semibold">
                        {other.name}
                      </span>

                      <span className="whitespace-nowrap text-xs font-medium text-foreground-3">
                        {other.count}
                      </span>

                      <ChevronRight
                        className="size-3.5 text-foreground-3 rtl:rotate-180"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className={cardClass}>
              <h2 className="h-6 text-base font-semibold">{t("themePage.data")}</h2>

              <ul className="mt-2">
                {members.map((row) => (
                  <li
                    key={row.indicatorId}
                    className="flex h-14 flex-col justify-center gap-1 border-t border-border first:border-t-0"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-caption font-semibold">
                        {t(`indicators.${toMessageKey(row.indicatorId)}`)}
                      </span>

                      <span className="font-mono text-xs font-medium text-foreground-3">
                        {row.indicatorId}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-foreground-3"
                          style={{
                            width: `${Math.min((row.coveredCount / overview.countryCount) * 100, 100)}%`,
                          }}
                        />
                      </div>

                      <span className="whitespace-nowrap text-xs font-medium text-foreground-3">
                        {t("themePage.coverage", {
                          count: row.coveredCount,
                          total: overview.countryCount,
                          year: row.year ?? "",
                        })}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </section>
    </PageShell>
  );
}

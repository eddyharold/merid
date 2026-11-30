import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { THEME_IDS } from "@merid/domain";

import { wrapClass } from "@/components/button-classes";
import { PageShell } from "@/components/page-shell";
import { ThemesBrowser } from "@/components/themes-browser";
import type { ThemeCardView } from "@/components/themes-browser";
import { routing } from "@/i18n/routing";
import { loadIndicatorsOverview, loadNewsFeed } from "@/lib/container";
import { buildIndicatorRows } from "@/lib/indicators-view";
import { buildCountryNamer, buildTrendLabels, buildUnitLabels } from "@/lib/labels";

const ORDERS = ["site", "news", "alpha"] as const;

export default async function ThemesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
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

  const rows = buildIndicatorRows(overview, locale, {
    indicatorName: (key) => t(`indicators.${key}`),
    unitLabels: buildUnitLabels(t),
    pointsLabel: t("trend.points"),
    countryName: buildCountryNamer(locale),
    andOthers: (count) => t("indicatorsPage.andOthers", { count }),
    sparkAlt: (change) => t("indicatorsPage.sparkAlt", { change }),
  });
  const themeByIndicator = new Map(rows.map((row) => [row.id, row.themeId]));
  const newsByTheme = new Map<string, number>();
  for (const { item } of feed?.items ?? []) {
    const themeId = themeByIndicator.get(item.indicatorId);
    if (themeId) newsByTheme.set(themeId, (newsByTheme.get(themeId) ?? 0) + 1);
  }

  const themes = THEME_IDS.map((id): ThemeCardView => {
    const members = rows.filter((row) => row.themeId === id);
    const first = members[0];
    const name = t(`themes.${id}`);
    const newsCount = newsByTheme.get(id) ?? 0;

    return {
      id,
      name,
      indicatorCount: t("themesPage.indicatorCount", { count: members.length }),
      description: t(`themesPage.descriptions.${id}`),
      indicators: members.map((row) => row.name),
      newsCount,
      newsText: t("themesPage.news", { count: newsCount }),
      keyLabel: first ? `${first.name}, ${first.year}` : "",
      keyValue: first?.world ?? "n.d.",
      change: first?.change10y,
      sparkline: first?.sparkline,
      sparkAlt: first
        ? t("themesPage.sparkAlt", { label: first.name, change: first.change10y?.text ?? "n.d." })
        : "",
      searchText: [name, ...members.map((row) => row.name)].join(" ").toLowerCase(),
    };
  }).filter((theme) => theme.indicators.length > 0);

  const counts = Array.from({ length: themes.length + 1 }, (_, count) => String(count));
  const newsTotal = feed?.items.length ?? 0;
  const generated = new Date(overview.generatedAt);
  const lastRun = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }).format(
    generated,
  );
  const publishedOn = new Intl.DateTimeFormat(locale, {
    weekday: "long",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(generated);
  const count = overview.indicators.length;

  return (
    <PageShell locale={locale}>
      <section className="pt-8">
        <div className={wrapClass}>
          <div className="mb-6 flex min-h-18 flex-wrap items-center justify-between gap-8">
            <div>
              <h1 className="text-display font-bold leading-10 tracking-tight">
                {t("themesPage.title")}
              </h1>
              <p className="mt-1 text-caption text-foreground-3">
                {t("themesPage.subtitle", { count, themes: themes.length })}
              </p>
            </div>

            <dl className="flex h-14 whitespace-nowrap">
              {[
                [t("themesPage.stats.themes"), String(themes.length)],
                [t("themesPage.stats.indicators"), String(count)],
                [t("themesPage.stats.news"), String(newsTotal)],
                [t("themesPage.stats.lastRun"), lastRun],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex flex-col justify-center gap-0.5 border-s border-border px-5 first:border-s-0 last:pe-0"
                >
                  <dt className="text-xs font-medium text-foreground-3">{label}</dt>
                  <dd className="m-0 font-mono text-xl font-semibold leading-7">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <ThemesBrowser
            themes={themes}
            locale={locale}
            trendLabels={buildTrendLabels(t)}
            orderNames={
              Object.fromEntries(ORDERS.map((id) => [id, t(`themesPage.orders.${id}`)])) as Record<
                (typeof ORDERS)[number],
                string
              >
            }
            shownTexts={Object.fromEntries(
              counts.map((value) => [value, t("themesPage.shown", { count: Number(value) })]),
            )}
            summary={[
              t("themesPage.summaryThemes", { count: themes.length }),
              t("indicatorsPage.results", { count }),
              t("themesPage.summaryNews", { count: newsTotal, date: publishedOn }),
            ]}
            keyFigureNote={t("themesPage.keyFigureNote")}
            viewTheme={t("themesPage.viewTheme")}
            labels={{
              searchLabel: t("themesPage.searchLabel"),
              searchPlaceholder: t("themesPage.searchPlaceholder"),
              withNews: t("themesPage.withNews"),
              orderLabel: t("themesPage.orderLabel"),
              empty: t("themesPage.noResult"),
            }}
          />
        </div>
      </section>
    </PageShell>
  );
}

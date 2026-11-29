import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { THEME_IDS } from "@merid/domain";
import type { Direction, ThemeId, Unit } from "@merid/domain";

import { wrapClass } from "@/components/button-classes";
import { IndicatorsExplorer } from "@/components/indicators-explorer";
import { PageShell } from "@/components/page-shell";
import { routing } from "@/i18n/routing";
import { loadIndicatorsOverview } from "@/lib/container";
import { buildIndicatorRows } from "@/lib/indicators-view";

const UNITS = [
  "percent",
  "usd_ppp",
  "usd",
  "count",
  "years",
  "per_100",
  "per_1000",
  "index",
  "ugm3",
  "tonnes_per_capita",
] as const;
const DIRECTIONS = ["all", "higher_better", "lower_better", "neutral"] as const;

export default async function IndicatorsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, overview] = await Promise.all([getTranslations(), loadIndicatorsOverview()]);
  const display = new Intl.DisplayNames([locale], { type: "region" });
  const unitLabels = Object.fromEntries(UNITS.map((unit) => [unit, t(`units.${unit}`)])) as Record<
    Unit,
    string
  >;
  const rows = overview
    ? buildIndicatorRows(overview, locale, {
        indicatorName: (key) => t(`indicators.${key}`),
        unitLabels,
        pointsLabel: t("trend.points"),
        countryName: (iso2, fallback) => (iso2 ? (display.of(iso2) ?? fallback) : fallback),
        andOthers: (count) => t("indicatorsPage.andOthers", { count }),
        sparkAlt: (change) => t("indicatorsPage.sparkAlt", { change }),
      })
    : [];
  const themeIds = THEME_IDS.filter((id) => rows.some((row) => row.themeId === id));
  const counts = Array.from({ length: rows.length + 1 }, (_, count) => String(count));
  const lastRun = overview
    ? new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }).format(
        new Date(overview.generatedAt),
      )
    : "";

  return (
    <PageShell locale={locale}>
      {overview ? (
        <section className="pt-8">
          <div className={wrapClass}>
            <div className="mb-6 flex min-h-18 flex-wrap items-center justify-between gap-8">
              <div>
                <h1 className="text-display font-bold leading-10 tracking-tight">
                  {t("indicatorsPage.title")}
                </h1>
                <p className="mt-1 text-caption text-foreground-3">
                  {t("indicatorsPage.subtitle", { count: rows.length })}
                </p>
              </div>

              <dl className="flex h-14 whitespace-nowrap">
                {[
                  [t("indicatorsPage.stats.indicators"), String(rows.length)],
                  [t("indicatorsPage.stats.themes"), String(themeIds.length)],
                  [t("indicatorsPage.stats.countries"), String(overview.countryCount)],
                  [t("indicatorsPage.stats.lastRun"), lastRun],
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

            <IndicatorsExplorer
              rows={rows}
              themeIds={themeIds}
              themeNames={
                Object.fromEntries(THEME_IDS.map((id) => [id, t(`themes.${id}`)])) as Record<
                  ThemeId,
                  string
                >
              }
              directionNames={
                Object.fromEntries(
                  DIRECTIONS.map((id) => [id, t(`indicatorsPage.directions.${id}`)]),
                ) as Record<Direction | "all", string>
              }
              directionTexts={{
                higher_better: t("indicatorsPage.directionText.higher_better"),
                lower_better: t("indicatorsPage.directionText.lower_better"),
                neutral: t("indicatorsPage.directionText.neutral"),
              }}
              trendLabels={{
                fav: t("trend.favorable"),
                unfav: t("trend.unfavorable"),
                flat: t("trend.neutral"),
              }}
              coverageNames={{
                all: t("indicatorsPage.coverage.all"),
                wide: t("indicatorsPage.coverage.wide"),
                medium: t("indicatorsPage.coverage.medium"),
                narrow: t("indicatorsPage.coverage.narrow"),
              }}
              sortNames={{
                theme: t("indicatorsPage.sort.theme"),
                name: t("indicatorsPage.sort.name"),
                coverage: t("indicatorsPage.sort.coverage"),
                year: t("indicatorsPage.sort.year"),
              }}
              labels={{
                coverageLabel: t("indicatorsPage.coverage.label"),
                sortLabel: t("indicatorsPage.sort.label"),
                searchLabel: t("indicatorsPage.searchLabel"),
                searchPlaceholder: t("indicatorsPage.searchPlaceholder"),
                directionLabel: t("indicatorsPage.directionLabel"),
                themeFilter: t("indicatorsPage.themeFilter"),
                allThemes: t("indicatorsPage.allThemes"),
                empty: t("indicatorsPage.empty"),
                tableLabel: t("indicatorsPage.tableLabel"),
                viewRanking: t("indicatorsPage.viewRanking"),
                coverageNote: t("indicatorsPage.coverageNote"),
                columns: {
                  indicator: t("indicatorsPage.columns.indicator"),
                  year: t("indicatorsPage.columns.year"),
                  countries: t("indicatorsPage.columns.countries"),
                  world: t("indicatorsPage.columns.world"),
                  tenYears: t("indicatorsPage.columns.tenYears"),
                  curve: t("indicatorsPage.columns.curve"),
                  leader: t("indicatorsPage.columns.leader"),
                },
                resultsText: Object.fromEntries(
                  counts.map((count) => [
                    count,
                    t("indicatorsPage.results", { count: Number(count) }),
                  ]),
                ),
                groupCounts: Object.fromEntries(
                  counts.map((count) => [
                    count,
                    t("indicatorsPage.groupCount", { count: Number(count) }),
                  ]),
                ),
              }}
            />
          </div>
        </section>
      ) : (
        <p className={`${wrapClass} py-24 text-center text-foreground-3`}>{t("home.empty")}</p>
      )}
    </PageShell>
  );
}

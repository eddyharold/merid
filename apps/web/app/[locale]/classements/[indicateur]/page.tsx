import { ArrowDown, ArrowUp, Check, ChevronRight, Share, Star } from "lucide-react";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import type { IndicatorRanking } from "@merid/application";
import type { Unit } from "@merid/domain";

import { wrapClass } from "@/components/button-classes";
import { DistributionChart } from "@/components/distribution-chart";
import { Flag } from "@/components/flag";
import { GainsCard } from "@/components/gains-card";
import { Button } from "@/components/ui/button";
import { PageShell } from "@/components/page-shell";
import { RankingTable } from "@/components/ranking-table";
import { Separator } from "@/components/separator";
import { ThemeIcon } from "@/components/theme-icon";
import { Trend } from "@/components/trend";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { loadIndicatorRanking, loadIndicatorsOverview } from "@/lib/container";
import { formatChange, formatValue, joinValue, toMessageKey } from "@/lib/format";
import { buildDistribution, buildGains, buildRankingRows } from "@/lib/ranking-view";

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
const INITIAL_ROWS = 25;
const MONDAY = 1;
const DAYS_PER_WEEK = 7;

const cardClass = "rounded-lg border border-border bg-surface p-5";
const kpiClass =
  "flex flex-col gap-1 border-border px-4 py-3.5 first:ps-0 lg:border-s lg:first:border-s-0";

type Params = { locale: string; indicateur: string };

export async function generateStaticParams() {
  const overview = await loadIndicatorsOverview();
  if (!overview) return [];

  return routing.locales.flatMap((locale) =>
    overview.indicators.map((row) => ({ locale, indicateur: row.indicatorId })),
  );
}

function nextMonday(generatedAt: string): Date {
  const date = new Date(generatedAt);
  const daysAhead = ((MONDAY - date.getUTCDay() + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK) + 1;
  date.setUTCDate(date.getUTCDate() + daysAhead);

  return date;
}

export default async function RankingPage({ params }: { params: Promise<Params> }) {
  const { locale, indicateur } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, ranking] = await Promise.all([
    getTranslations(),
    loadIndicatorRanking(decodeURIComponent(indicateur)),
  ]);
  if (!ranking) notFound();

  const display = new Intl.DisplayNames([locale], { type: "region" });

  const unitLabels = Object.fromEntries(UNITS.map((unit) => [unit, t(`units.${unit}`)])) as Record<
    Unit,
    string
  >;

  const labels = {
    unitLabels,
    pointsLabel: t("trend.points"),
    countryName: (iso2: string | undefined, fallback: string) => {
      try {
        return iso2 ? (display.of(iso2) ?? fallback) : fallback;
      } catch {
        return fallback;
      }
    },
  };
  const trendLabels = {
    fav: t("trend.favorable"),
    unfav: t("trend.unfavorable"),
    flat: t("trend.neutral"),
  };

  const { indicator } = ranking;
  const name = t(`indicators.${toMessageKey(indicator.id)}`);
  const format = (value: number) =>
    joinValue(formatValue(value, indicator.unit, indicator.decimals, locale, unitLabels));
  const number = new Intl.NumberFormat(locale);

  const rows = buildRankingRows(ranking, locale, labels);
  const distribution = buildDistribution(ranking, locale, labels);

  const medianChange =
    ranking.medianChange5y &&
    formatChange(
      ranking.medianChange5y,
      indicator.direction,
      indicator.unit,
      locale,
      t("trend.points"),
    );

  const gains = {
    "5": buildGains(ranking, "change5y", locale, labels),
    "10": buildGains(ranking, "change10y", locale, labels),
  };

  const counts = Array.from({ length: rows.length + 1 }, (_, count) => String(count));

  const nextRun = new Intl.DateTimeFormat(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(nextMonday(ranking.generatedAt));

  return (
    <PageShell locale={locale}>
      <section className="pt-8">
        <div className={wrapClass}>
          <nav
            className="flex h-6 items-center gap-1.5 text-caption text-foreground-3"
            aria-label={t("ranking.breadcrumb")}
          >
            <Link href="/indicateurs" className="hover:text-foreground">
              {t("ranking.breadcrumb")}
            </Link>
            <ChevronRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />

            <Link href={`/themes/${indicator.themeId}`} className="hover:text-foreground">
              {t(`themes.${indicator.themeId}`)}
            </Link>

            <ChevronRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
            <span className="text-foreground">{name}</span>
          </nav>

          <div className="mt-2 flex min-h-16 flex-wrap items-center gap-4">
            <span className="flex size-14 flex-none items-center justify-center rounded-lg border border-border bg-muted text-foreground-2">
              <ThemeIcon themeId={indicator.themeId} className="size-6.5" />
            </span>

            <div className="min-w-0 flex-1">
              <h1 className="text-display font-bold leading-10 tracking-tight">{name}</h1>
              <p className="flex flex-wrap items-center text-caption text-foreground-3">
                {ranking.source?.name ?? "WDI"}
                <Separator />
                {t("ranking.dataYear", { year: ranking.year })}
                <Separator />
                {t("ranking.countriesRanked", { count: rows.length })}
                <Separator />

                <span className="inline-flex items-center gap-1 whitespace-nowrap font-semibold text-foreground-2">
                  {indicator.direction === "higher_better" && (
                    <ArrowUp className="size-3.5" strokeWidth={2.2} aria-hidden="true" />
                  )}
                  {indicator.direction === "lower_better" && (
                    <ArrowDown className="size-3.5" strokeWidth={2.2} aria-hidden="true" />
                  )}
                  {t(`ranking.direction.${indicator.direction}`)}
                </span>
              </p>
            </div>

            <Button variant="outline" size="icon" aria-label={t("ranking.addToList")}>
              <Star className="size-4" aria-hidden="true" />
            </Button>

            <Button variant="outline" size="icon" aria-label={t("ranking.share")}>
              <Share className="size-4" aria-hidden="true" />
            </Button>

            <Button asChild variant="outline" className="px-3.5 font-semibold">
              <Link href="/comparer">{t("ranking.compare")}</Link>
            </Button>
          </div>

          <dl className="mt-5 grid grid-cols-2 border-y border-border lg:grid-cols-4">
            <div className={kpiClass}>
              <dt className="text-xs font-medium text-foreground-3">{t("ranking.kpis.world")}</dt>
              <dd className="m-0 flex items-baseline gap-2">
                <span className="font-mono text-xl font-semibold leading-7">
                  {ranking.worldValue === undefined ? "n.d." : format(ranking.worldValue)}
                </span>

                <span className="text-xs text-foreground-3">
                  {t("ranking.kpiSub.year", { year: ranking.year })}
                </span>
              </dd>
            </div>

            <div className={kpiClass}>
              <dt className="text-xs font-medium text-foreground-3">{t("ranking.kpis.median")}</dt>
              <dd className="m-0 flex items-center gap-2">
                <span className="font-mono text-xl font-semibold leading-7">
                  {ranking.medianValue === undefined ? "n.d." : format(ranking.medianValue)}
                </span>

                {medianChange && <Trend change={medianChange} labels={trendLabels} />}
                <span className="text-xs text-foreground-3">
                  {t("ranking.kpiSub.overFiveYears")}
                </span>
              </dd>
            </div>

            <div className={`${kpiClass} border-t lg:border-t-0`}>
              <dt className="text-xs font-medium text-foreground-3">{t("ranking.kpis.top")}</dt>
              <dd className="m-0 flex items-baseline gap-2">
                <span className="font-mono text-xl font-semibold leading-7">
                  {number.format(ranking.topCount)}
                </span>

                {ranking.topValue !== undefined && (
                  <span className="text-xs text-foreground-3">
                    {t("ranking.kpiSub.tiedAt", { value: format(ranking.topValue) })}
                  </span>
                )}
              </dd>
            </div>

            <div className={`${kpiClass} border-t lg:border-t-0`}>
              <dt className="text-xs font-medium text-foreground-3">{t("ranking.kpis.covered")}</dt>
              <dd className="m-0 flex items-baseline gap-2">
                <span className="font-mono text-xl font-semibold leading-7">
                  {number.format(rows.length)}
                </span>

                <span className="text-xs text-foreground-3">
                  {t("ranking.kpiSub.ofTotal", { total: number.format(ranking.countryCount) })}
                </span>
              </dd>
            </div>
          </dl>

          <div className="mt-6 grid items-start gap-8 lg:grid-cols-rank">
            <div className="min-w-0">
              {distribution && ranking.distribution && (
                <article className="rounded-lg border border-border bg-surface px-6 py-5">
                  <div className="flex h-7 items-center justify-between gap-4">
                    <h2 className="text-base font-semibold">
                      {t("ranking.distribution.title", { count: rows.length })}
                    </h2>

                    <span className="flex items-center gap-1.5 whitespace-nowrap text-xs text-foreground-2">
                      <span className="inline-block w-3.5 border-t-2 border-dashed border-foreground-3" />
                      {t("ranking.distribution.world")}
                    </span>
                  </div>

                  <DistributionChart
                    distribution={distribution}
                    worldLabel={t("ranking.distribution.world")}
                    alt={t("ranking.distribution.alt", {
                      count: rows.length,
                      min: format(ranking.distribution.min),
                      max: format(ranking.distribution.max),
                      world: ranking.worldValue === undefined ? "n.d." : format(ranking.worldValue),
                    })}
                  />

                  <p className="text-xs text-foreground-3">
                    {t("ranking.distribution.note", {
                      min: format(ranking.distribution.min),
                      max: format(ranking.distribution.max),
                    })}
                  </p>
                </article>
              )}

              <RankingTable
                rows={rows}
                regions={ranking.regions}
                incomes={ranking.incomes}
                trendLabels={trendLabels}
                initialRows={INITIAL_ROWS}
                labels={{
                  viewLabel: t("ranking.table.viewLabel"),
                  views: {
                    ranking: t("ranking.table.views.ranking"),
                    progress: t("ranking.table.views.progress"),
                    newData: t("ranking.table.views.newData"),
                  },
                  allRegions: t("ranking.table.allRegions"),
                  allIncomes: t("ranking.table.allIncomes"),
                  regionLabel: t("ranking.table.regionLabel"),
                  incomeLabel: t("ranking.table.incomeLabel"),
                  csv: t("ranking.table.csv"),
                  csvFileName: `${indicator.id}.csv`,
                  csvHeader: t.raw("ranking.table.csvHeader") as string[],
                  empty: t("ranking.table.empty"),
                  showAll: Object.fromEntries(
                    counts.map((count) => [
                      count,
                      t("ranking.table.showAll", { count: Number(count) }),
                    ]),
                  ),
                  showLess: t("ranking.table.showLess"),
                  columns: {
                    rank: t("ranking.table.columns.rank"),
                    country: t("ranking.table.columns.country"),
                    value: t("ranking.table.columns.value"),
                    oneYear: t("ranking.table.columns.oneYear"),
                    fiveYears: t("ranking.table.columns.fiveYears"),
                    tenYears: t("ranking.table.columns.tenYears"),
                  },
                }}
              />
            </div>

            <aside className="flex flex-col gap-4">
              <GainsCard
                gains={gains}
                title={t("ranking.gains.title")}
                periodLabel={t("ranking.gains.period")}
                periodNames={{
                  "5": t("ranking.gains.periods.5"),
                  "10": t("ranking.gains.periods.10"),
                }}
                subtitles={{
                  "5": t("ranking.gains.subtitle", { years: 5 }),
                  "10": t("ranking.gains.subtitle", { years: 10 }),
                }}
                empty={t("ranking.gains.empty")}
                trendLabels={trendLabels}
              />

              <RecordsCard ranking={ranking} locale={locale} labels={labels} format={format} />

              <article className={cardClass}>
                <h2 className="text-base font-semibold">{t("ranking.method.title")}</h2>

                <ul className="mt-2.5 flex flex-col gap-2 text-caption text-foreground-2">
                  {(t.raw("ranking.method.items") as string[]).map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <Check className="size-3.5 flex-none text-foreground-3" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>

                <p className="mt-3 text-xs text-foreground-3">
                  {t("ranking.method.code", {
                    code: indicator.id,
                    license: ranking.source?.license ?? "CC BY 4.0",
                  })}
                </p>

                <Link
                  href="/methode"
                  className="mt-1.5 block text-caption font-semibold text-accent"
                >
                  {t("ranking.method.read")}
                </Link>
              </article>

              <article className={cardClass}>
                <h2 className="text-base font-semibold">{t("ranking.next.title")}</h2>
                <p className="mt-1 text-caption text-foreground-2">
                  {t("ranking.next.text", { date: nextRun })}
                </p>

                <div
                  className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"
                  aria-hidden="true"
                >
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${(rows.length / Math.max(ranking.countryCount, 1)) * 100}%` }}
                  />
                </div>

                <p className="mt-1.5 text-xs text-foreground-3">
                  {t("ranking.next.coverage", {
                    covered: number.format(rows.length),
                    total: number.format(ranking.countryCount),
                    year: ranking.year,
                  })}
                </p>
              </article>
            </aside>
          </div>
        </div>
      </section>
    </PageShell>
  );
}

async function RecordsCard({
  ranking,
  locale,
  labels,
  format,
}: {
  ranking: IndicatorRanking;
  locale: string;
  labels: { countryName: (iso2: string | undefined, fallback: string) => string };
  format: (value: number) => string;
}) {
  const t = await getTranslations({ locale });

  return (
    <article className={cardClass}>
      <h2 className="text-base font-semibold">{t("ranking.records.title")}</h2>
      <p className="mt-1 text-xs text-foreground-3">{t("ranking.records.subtitle")}</p>

      {ranking.records.length === 0 && (
        <p className="mt-3 text-caption text-foreground-3">{t("ranking.records.empty")}</p>
      )}

      <ul className="mt-2">
        {ranking.records.map((record) => (
          <li
            key={record.country.code}
            className="flex h-14 items-center gap-2.5 border-t border-border first:border-t-0"
          >
            <Flag iso2={record.country.iso2} />

            <span className="min-w-0 flex-1">
              <span className="block truncate text-caption font-semibold">
                {labels.countryName(record.country.iso2, record.country.name)}
              </span>

              <span className="block truncate font-mono text-xs text-foreground-3">
                {format(record.value)}
                <Separator />
                {record.year}
              </span>
            </span>

            <span className="text-micro font-semibold uppercase tracking-wider text-new">
              {t("ranking.records.badge")}
            </span>
          </li>
        ))}
      </ul>
    </article>
  );
}

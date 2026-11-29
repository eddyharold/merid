import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import type { Unit } from "@merid/domain";

import { wrapClass } from "@/components/button-classes";
import { CategoryBar } from "@/components/category-bar";
import { HomeTable } from "@/components/home-table";
import { FeaturedCard, IndicatorCards, ProgressCard } from "@/components/home-sections";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { loadHomeOverview } from "@/lib/container";
import { buildTableViews, toMessageKey } from "@/lib/home-view";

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

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, overview] = await Promise.all([getTranslations(), loadHomeOverview()]);

  const { featured } = overview ?? {};
  const display = new Intl.DisplayNames([locale], { type: "region" });
  const unitLabels = Object.fromEntries(UNITS.map((unit) => [unit, t(`units.${unit}`)])) as Record<
    Unit,
    string
  >;

  const indicatorName = featured ? t(`indicators.${toMessageKey(featured.indicatorId)}`) : "";
  const tableViews =
    overview && featured
      ? buildTableViews(
          overview.table,
          featured.direction,
          featured.unit,
          featured.decimals,
          locale,
          {
            unitLabels,
            pointsLabel: t("trend.points"),
            countryName: (iso2, fallback) => (iso2 ? (display.of(iso2) ?? fallback) : fallback),
          },
        )
      : undefined;

  return (
    <>
      <SiteHeader locale={locale} />

      <CategoryBar />

      <main>
        {overview && featured && tableViews ? (
          <>
            <section className="pt-6">
              <div className={`${wrapClass} grid grid-cols-1 gap-6 xl:grid-cols-hero`}>
                <FeaturedCard featured={featured} locale={locale} />
                <ProgressCard progress={overview.progress} locale={locale} />
              </div>
            </section>

            <section className={wrapClass}>
              <div className="mt-10 mb-2 flex min-h-10 items-center justify-between gap-3">
                <h2 className="text-xl font-semibold leading-7 tracking-tight">
                  {t("home.indicatorsTitle")}
                </h2>

                <Link href="/" className="text-caption font-semibold text-accent">
                  {t("home.indicatorsAll", { count: overview.indicatorCount })}
                </Link>
              </div>

              <IndicatorCards cards={overview.cards} locale={locale} />

              <HomeTable
                views={tableViews}
                titles={{
                  ranking: t("home.tableTitle.ranking", { indicator: indicatorName }),
                  progress: t("home.tableTitle.progress", { indicator: indicatorName }),
                  newData: t("home.tableTitle.newData", { indicator: indicatorName }),
                }}
                viewNames={{
                  ranking: t("home.views.ranking"),
                  progress: t("home.views.progress"),
                  newData: t("home.views.newData"),
                }}
                viewLabel={t("home.view")}
                columns={{
                  rank: t("home.columns.rank"),
                  country: t("home.columns.country"),
                  value: t("home.columns.value"),
                  oneYear: t("home.columns.oneYear"),
                  fiveYears: t("home.columns.fiveYears"),
                  tenYears: t("home.columns.tenYears"),
                  region: t("home.columns.region"),
                  curve: t("home.columns.curve"),
                }}
                emptyLabel={t("home.tableEmpty")}
                trendLabels={{
                  fav: t("trend.favorable"),
                  unfav: t("trend.unfavorable"),
                  flat: t("trend.neutral"),
                }}
              />
            </section>
          </>
        ) : (
          <p className={`${wrapClass} py-24 text-center text-foreground-3`}>{t("home.empty")}</p>
        )}
      </main>

      <div className="h-12" />

      <SiteFooter />
    </>
  );
}

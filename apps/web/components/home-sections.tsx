import { Share, Star } from "lucide-react";
import { getTranslations } from "next-intl/server";

import type { HomeCard, HomeFeatured, HomeProgress } from "@merid/application";
import type { Unit } from "@merid/domain";

import { Button } from "@/components/ui/button";
import { FeaturedChart } from "@/components/featured-chart";
import { Flag } from "@/components/flag";
import { Separator } from "@/components/separator";
import { ThemeIcon } from "@/components/theme-icon";
import { Trend } from "@/components/trend";
import { Link } from "@/i18n/navigation";
import { buildChartViews } from "@/lib/home-view";
import { formatChange, formatValue, joinValue, toMessageKey } from "@/lib/format";

const cardClass = "rounded-lg border border-border bg-surface";
const GAUGE_PATH = "M8 54 A44 44 0 0 1 96 54";

async function useLabels(locale: string) {
  const t = await getTranslations();
  const display = new Intl.DisplayNames([locale], { type: "region" });
  const unitLabels = Object.fromEntries(
    (
      [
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
      ] as const
    ).map((unit) => [unit, t(`units.${unit}`)]),
  ) as Record<Unit, string>;

  return {
    t,
    unitLabels,
    pointsLabel: t("trend.points"),
    trendLabels: {
      fav: t("trend.favorable"),
      unfav: t("trend.unfavorable"),
      flat: t("trend.neutral"),
    },
    countryName: (iso2: string | undefined, fallback: string) => {
      try {
        return iso2 ? (display.of(iso2) ?? fallback) : fallback;
      } catch {
        return fallback;
      }
    },
  };
}

export async function FeaturedCard({
  featured,
  locale,
}: {
  featured: HomeFeatured;
  locale: string;
}) {
  const labels = await useLabels(locale);
  const { t } = labels;

  const indicator = t(`indicators.${toMessageKey(featured.indicatorId)}`);
  const value = formatValue(
    featured.value,
    featured.unit,
    featured.decimals,
    locale,
    labels.unitLabels,
  );

  const change =
    featured.change1y &&
    formatChange(featured.change1y, featured.direction, featured.unit, locale, labels.pointsLabel);
  const charts = buildChartViews(featured.series, locale, ({ from, to, start, end }) =>
    t("home.chartAlt", { indicator, from, to, start, end }),
  );

  return (
    <article className={`${cardClass} flex min-h-105 flex-col p-4 md:p-6`}>
      <div className="flex items-center gap-3">
        <span className="flex size-10 flex-none items-center justify-center rounded-lg bg-muted text-foreground-2">
          <ThemeIcon themeId={featured.themeId} />
        </span>

        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold leading-6">{indicator}</h2>
          <p className="flex items-center text-xs font-medium text-foreground-3">
            {t("home.world")}
            <Separator />
            {t("home.countriesRanked", { count: featured.rankedCount })}
            <Separator />
            {t("home.provider")}
          </p>
        </div>

        <Button variant="outline" size="icon" aria-label={t("home.addToList")}>
          <Star className="size-4" aria-hidden="true" />
        </Button>

        <Button variant="outline" size="icon" aria-label={t("home.share")}>
          <Share className="size-4" aria-hidden="true" />
        </Button>
      </div>

      <div className="mt-3 flex flex-wrap items-baseline gap-3">
        <span className="font-mono text-display font-semibold leading-9 tracking-tight tabular-nums md:text-metric md:leading-11">
          {value.text}
          {value.unit && (
            <span className="ms-1 font-sans text-base md:text-xl font-medium tracking-normal text-foreground-3">
              {value.unit}
            </span>
          )}
        </span>

        {change && <Trend change={change} labels={labels.trendLabels} />}

        <span className="text-caption text-foreground-3">
          {t("home.overOneYear")}, {t("home.dataYear", { year: featured.year })}
        </span>
      </div>

      <FeaturedChart
        charts={charts}
        periodLabel={t("home.period")}
        periodNames={{ 5: t("home.periods.5"), 10: t("home.periods.10"), 20: t("home.periods.20") }}
        source={t("home.source")}
      />
    </article>
  );
}

export async function ProgressCard({
  progress,
  locale,
}: {
  progress: ReadonlyArray<HomeProgress>;
  locale: string;
}) {
  const labels = await useLabels(locale);
  const { t } = labels;

  return (
    <aside className={`${cardClass} flex min-h-105 flex-col p-5`}>
      <div className="flex h-8 items-center justify-between">
        <h2 className="text-base font-semibold leading-6">{t("home.progressTitle")}</h2>
        <span className="text-xs font-semibold text-foreground-3">{t("home.overFiveYears")}</span>
      </div>

      <ul className="mt-2 list-none p-0">
        {progress.slice(0, 6).map((item) => {
          const change = formatChange(
            item.change,
            item.direction,
            "percent",
            locale,
            labels.pointsLabel,
          );

          return (
            <li
              key={`${item.country.code}-${item.indicatorId}`}
              className="grid grid-cols-mini items-center gap-x-2.5 border-t border-border py-2.75 first:border-t-0"
            >
              <Flag iso2={item.country.iso2} />

              <div className="min-w-0">
                <div className="truncate font-semibold">
                  {labels.countryName(item.country.iso2, item.country.name)}
                </div>

                <div className="truncate text-xs font-medium text-foreground-3">
                  {t(`indicators.${toMessageKey(item.indicatorId)}`)}
                </div>
              </div>

              <Trend change={change} labels={labels.trendLabels} />
            </li>
          );
        })}
      </ul>

      <Link href="/indicateurs" className="mt-auto text-caption font-semibold text-accent">
        {t("home.progressAll")}
      </Link>
    </aside>
  );
}

export async function IndicatorCards({
  cards,
  locale,
}: {
  cards: ReadonlyArray<HomeCard>;
  locale: string;
}) {
  const labels = await useLabels(locale);
  const { t } = labels;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const isGauge = card.unit === "percent" && card.worldValue !== undefined;
        const fmt = (value: number) =>
          joinValue(formatValue(value, card.unit, card.decimals, locale, labels.unitLabels));
        const change5y =
          card.change5y &&
          formatChange(card.change5y, card.direction, card.unit, locale, labels.pointsLabel);

        return (
          <article key={card.indicatorId} className={`${cardClass} flex min-h-55 flex-col p-4`}>
            <div className="flex h-10 items-center gap-2.5">
              <span className="flex size-10 flex-none items-center justify-center rounded-lg bg-muted text-foreground-2">
                <ThemeIcon themeId={card.themeId} />
              </span>

              <h3 className="min-w-0 flex-1 text-caption font-semibold">
                {t(`indicators.${toMessageKey(card.indicatorId)}`)}
              </h3>
            </div>

            {isGauge ? (
              <>
                <div className="mt-3 flex items-center gap-3">
                  <svg
                    width="104"
                    height="60"
                    viewBox="0 0 104 60"
                    role="img"
                    aria-label={`${t("home.worldAverage")} ${fmt(card.worldValue ?? 0)}`}
                  >
                    <path
                      d={GAUGE_PATH}
                      fill="none"
                      className="stroke-muted"
                      strokeWidth={8}
                      strokeLinecap="round"
                    />

                    <path
                      d={GAUGE_PATH}
                      fill="none"
                      className="stroke-accent"
                      strokeWidth={8}
                      strokeLinecap="round"
                      pathLength={100}
                      strokeDasharray={`${card.worldValue ?? 0} 100`}
                    />
                  </svg>

                  <div>
                    <div className="font-mono text-2xl font-semibold tracking-tight">
                      {fmt(card.worldValue ?? 0)}
                    </div>

                    <div className="text-xs font-medium text-foreground-3">
                      {t("home.worldAverage")}
                    </div>
                  </div>
                </div>

                {change5y && (
                  <div className="mt-2.5 flex items-center gap-2">
                    <Trend change={change5y} labels={labels.trendLabels} />
                    <span className="text-xs font-medium text-foreground-3">
                      {t("home.overFiveYears")}
                    </span>
                  </div>
                )}
              </>
            ) : (
              <ul className="mt-2 list-none p-0">
                {card.leaders.map((leader) => {
                  const change =
                    leader.change1y &&
                    formatChange(
                      leader.change1y,
                      card.direction,
                      card.unit,
                      locale,
                      labels.pointsLabel,
                    );

                  return (
                    <li
                      key={leader.country.code}
                      className="grid h-8 grid-cols-mrow items-center gap-x-2"
                    >
                      <Flag iso2={leader.country.iso2} />
                      <span className="truncate text-caption font-medium">
                        {labels.countryName(leader.country.iso2, leader.country.name)}
                      </span>

                      <span className="font-mono text-caption font-semibold tabular-nums">
                        {fmt(leader.value)}
                      </span>

                      {change ? (
                        <Trend change={change} labels={labels.trendLabels} iconOnly />
                      ) : (
                        <span />
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="mt-auto flex items-center justify-between border-t border-border pt-2.5 text-xs text-foreground-3">
              <span>
                {isGauge || card.worldValue === undefined
                  ? t("home.footerTheme", { theme: t(`themes.${card.themeId}`), year: card.year })
                  : t("home.worldMedian", { value: fmt(card.worldValue) })}
              </span>

              <span className="font-mono">
                {t("home.countriesCount", { count: card.rankedCount })}
              </span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

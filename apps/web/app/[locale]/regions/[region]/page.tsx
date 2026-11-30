import { ChevronRight, Globe } from "lucide-react";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import type { Change, CountrySummary, RegionIndicatorRow } from "@merid/application";
import { THEME_IDS } from "@merid/domain";

import { wrapClass } from "@/components/button-classes";
import { CopyLinkButton } from "@/components/copy-link-button";
import { Flag } from "@/components/flag";
import { PageShell } from "@/components/page-shell";
import { Rank } from "@/components/rank";
import { ThemeIcon } from "@/components/theme-icon";
import { Trend } from "@/components/trend";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import {
  loadCountriesOverview,
  loadNewsFeed,
  loadRegionCodes,
  loadRegionProfile,
} from "@/lib/container";
import { sortIncomeNames } from "@/lib/countries-view";
import { formatChange, formatValue, joinValue, toMessageKey } from "@/lib/format";
import { buildCountryNamer, buildTrendLabels, buildUnitLabels } from "@/lib/labels";
import { describeNews } from "@/lib/news-view";

const PERCENT = 100;
const RANKING_LENGTH = 10;
const COMPARE_LENGTH = 5;
const NEWS_LENGTH = 4;
const POPULATION_ID = "SP.POP.TOTL";
const RANKING_INDICATOR_ID = "SP.DYN.LE00.IN";
const KPI_IDS = [RANKING_INDICATOR_ID, "EG.ELC.ACCS.ZS", "IT.NET.USER.ZS", "NY.GDP.PCAP.PP.CD"];
const INCOME_TONES = ["bg-flat", "bg-accent", "bg-fav", "bg-new"];

type Params = { locale: string; region: string };

export async function generateStaticParams() {
  const codes = await loadRegionCodes();

  return routing.locales.flatMap((locale) => codes.map((region) => ({ locale, region })));
}

function gapChange(unit: string, region: number, world: number): Change | undefined {
  if (unit === "percent") return { value: region - world, kind: "points" };
  if (world === 0) return undefined;

  return { value: ((region - world) / Math.abs(world)) * PERCENT, kind: "percent" };
}

function extremes(row: RegionIndicatorRow, countries: ReadonlyArray<CountrySummary>) {
  const scored = countries.flatMap((country) => {
    const value = country.values[row.indicatorId];

    return value === undefined ? [] : [{ country, value }];
  });
  if (scored.length === 0) return undefined;

  const ascending = scored.toSorted((left, right) => left.value - right.value);
  const lowest = ascending[0];
  const highest = ascending.at(-1);
  if (!lowest || !highest) return undefined;

  return row.direction === "lower_better"
    ? { best: lowest, worst: highest }
    : { best: highest, worst: lowest };
}

export default async function RegionPage({ params }: { params: Promise<Params> }) {
  const { locale, region: regionCode } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, profile, overview, feed] = await Promise.all([
    getTranslations(),
    loadRegionProfile(regionCode),
    loadCountriesOverview(),
    loadNewsFeed(),
  ]);
  if (!profile) notFound();

  const unitLabels = buildUnitLabels(t);
  const trendLabels = buildTrendLabels(t);
  const countryName = buildCountryNamer(locale);
  const countries = profile.countries.map((country) => ({
    ...country,
    displayName: countryName(country.country.iso2, country.country.name),
  }));
  const nameOf = (code: string) =>
    countries.find((country) => country.country.code === code)?.displayName ?? code;
  const memberCodes = new Set(countries.map((country) => country.country.code));
  const rowById = new Map(profile.indicators.map((row) => [row.indicatorId as string, row]));
  const format = (row: RegionIndicatorRow, value: number | undefined) =>
    value === undefined
      ? undefined
      : formatValue(value, row.unit, row.decimals, locale, unitLabels);

  const population = rowById.get(POPULATION_ID);
  const populationText = population && format(population, population.regionValue);
  const kpis = KPI_IDS.flatMap((id) => {
    const row = rowById.get(id);
    const region = row && format(row, row.regionValue);
    const world = row && format(row, row.worldValue);
    if (
      !row ||
      !region ||
      !world ||
      row.regionValue === undefined ||
      row.worldValue === undefined
    ) {
      return [];
    }

    const gap = formatValue(
      Math.abs(row.regionValue - row.worldValue),
      row.unit,
      row.decimals,
      locale,
      unitLabels,
    );

    return [{ row, region, world, gap }];
  });

  const themes = THEME_IDS.flatMap((themeId) => {
    const rows = profile.indicators.filter((row) => row.themeId === themeId);
    if (rows.length === 0) return [];

    const scored = rows.filter((row) => row.isBetter !== undefined);

    return [
      {
        themeId,
        rows,
        scored: scored.length,
        better: scored.filter((row) => row.isBetter).length,
      },
    ];
  });

  const rankingRow =
    rowById.get(RANKING_INDICATOR_ID) ??
    profile.indicators.find((row) => row.direction !== "neutral");
  const ranking = rankingRow
    ? countries
        .flatMap((country) => {
          const value = country.values[rankingRow.indicatorId];

          return value === undefined ? [] : [{ country, value }];
        })
        .toSorted((left, right) =>
          rankingRow.direction === "lower_better"
            ? left.value - right.value
            : right.value - left.value,
        )
        .slice(0, RANKING_LENGTH)
    : [];

  const dateFormat = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long" });
  const news = (feed?.items ?? [])
    .filter(
      (entry) =>
        entry.item.regionCode === profile.region.code ||
        (entry.country !== undefined && memberCodes.has(entry.country.code)),
    )
    .slice(0, NEWS_LENGTH)
    .map((entry) => ({
      id: entry.item.id,
      iso2: entry.country?.iso2,
      ...describeNews(t, locale, unitLabels, entry),
      date: dateFormat.format(new Date(entry.item.createdAt)),
    }));

  const picks = countries.slice(0, COMPARE_LENGTH);
  const incomeNames = sortIncomeNames(
    countries.map((country) => country.incomeName ?? ""),
    locale,
  );
  const income = incomeNames.map((name, index) => ({
    name,
    count: countries.filter((country) => country.incomeName === name).length,
    tone: INCOME_TONES[index] ?? "bg-flat",
  }));
  const regions = overview?.regions ?? [];

  return (
    <PageShell locale={locale}>
      <section className="pt-6">
        <div className={wrapClass}>
          <nav
            className="flex h-6 items-center gap-1.5 text-caption text-foreground-3"
            aria-label={t("region.breadcrumb")}
          >
            <Link href="/pays" className="hover:text-foreground">
              {t("nav.countries")}
            </Link>

            <ChevronRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />

            <Link href="/pays" className="hover:text-foreground">
              {t("region.breadcrumb")}
            </Link>

            <ChevronRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />

            <span className="text-foreground">{profile.region.name}</span>
          </nav>

          <div className="mt-2 flex min-h-18 items-center gap-4">
            <span
              className="flex size-16 flex-none items-center justify-center rounded-lg bg-accent-soft text-accent"
              aria-hidden="true"
            >
              <Globe className="size-7" />
            </span>

            <div className="min-w-0 flex-1">
              <h1 className="text-display font-bold leading-10 tracking-tight">
                {profile.region.name}
              </h1>

              <p className="mt-1 flex flex-wrap items-center gap-y-1 text-caption text-foreground-3">
                {t("region.kind")}

                <span className="mx-2 inline-block h-3 w-px bg-border-strong" aria-hidden="true" />

                {t("region.countryCount", { count: countries.length })}

                {populationText && (
                  <>
                    <span
                      className="mx-2 inline-block h-3 w-px bg-border-strong"
                      aria-hidden="true"
                    />

                    {t("region.inhabitants", { population: joinValue(populationText) })}
                  </>
                )}
              </p>
            </div>

            <CopyLinkButton label={t("region.copyLink")} doneLabel={t("region.copied")} />

            <Button asChild variant="outline" className="px-3.5 font-semibold">
              <Link
                href={`/comparer?pays=${picks.map((country) => country.country.code).join(",")}`}
              >
                {t("region.compareHers")}
              </Link>
            </Button>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {kpis.map(({ row, region, world, gap }) => (
              <div
                key={row.indicatorId}
                className="flex h-25 min-w-0 flex-col justify-between rounded-lg border border-border bg-surface px-4 py-3"
              >
                <span className="truncate text-xs font-medium text-foreground-3">
                  {t(`indicators.${toMessageKey(row.indicatorId)}`)}
                </span>

                <span className="font-mono text-2xl leading-7.5 font-semibold">
                  {region.text}

                  {region.unit && (
                    <span className="ms-1 font-sans text-xs font-medium text-foreground-3">
                      {region.unit}
                    </span>
                  )}
                </span>

                <span className="flex items-center gap-2 text-xs font-medium whitespace-nowrap text-foreground-3">
                  {t("region.world")}
                  <b className="font-mono font-semibold text-foreground-2">{joinValue(world)}</b>
                  <span className="h-3 w-px bg-border-strong" aria-hidden="true" />
                  {t("region.gapOf", { value: joinValue(gap) })}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-col gap-8 xl:flex-row xl:items-start">
            <article className="min-w-0 flex-1 overflow-hidden rounded-lg border border-border bg-surface">
              <div className="flex h-16 items-center gap-3 px-5 whitespace-nowrap">
                <h2 className="text-base leading-6 font-semibold">{t("region.indicatorsTitle")}</h2>

                <span className="text-caption text-foreground-3">
                  {t("region.indicatorsCount", {
                    count: profile.indicators.length,
                    themes: themes.length,
                  })}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-200 text-start">
                  <thead>
                    <tr className="h-11 border-t border-border bg-subtle text-xs font-semibold whitespace-nowrap text-foreground-3">
                      <th scope="col" className="ps-5 pe-3 text-start font-semibold">
                        {t("region.columns2.indicator")}
                      </th>
                      <th scope="col" className="w-26 px-3 text-end font-semibold">
                        {t("region.columns2.region")}
                      </th>
                      <th scope="col" className="w-24 px-3 text-end font-semibold">
                        {t("region.columns2.world")}
                      </th>
                      <th scope="col" className="w-24 px-3 text-end font-semibold">
                        {t("region.columns2.gap")}
                      </th>
                      <th scope="col" className="w-54 ps-3 pe-5 text-start font-semibold">
                        {t("region.columns2.extremes")}
                      </th>
                    </tr>
                  </thead>

                  {themes.map((theme) => (
                    <tbody key={theme.themeId}>
                      <tr className="h-16 border-t border-border bg-subtle/60">
                        <th scope="colgroup" colSpan={5} className="px-5 text-start font-normal">
                          <span className="flex items-center gap-3 whitespace-nowrap">
                            <span className="flex size-8 flex-none items-center justify-center rounded-lg bg-muted text-foreground-2">
                              <ThemeIcon themeId={theme.themeId} />
                            </span>

                            <span className="text-lead font-semibold">
                              {t(`themes.${theme.themeId}`)}
                            </span>

                            <span className="text-xs font-medium text-foreground-3">
                              {t("themesPage.indicatorCount", { count: theme.rows.length })}
                            </span>

                            <span className="ms-auto text-xs font-medium text-foreground-3">
                              {theme.scored > 0
                                ? t("region.betterThanWorld", {
                                    better: theme.better,
                                    scored: theme.scored,
                                  })
                                : t("region.neutralTheme", { count: theme.rows.length })}
                            </span>
                          </span>
                        </th>
                      </tr>

                      {theme.rows.map((row) => {
                        const region = format(row, row.regionValue);
                        const world = format(row, row.worldValue);
                        const gap =
                          row.regionValue !== undefined && row.worldValue !== undefined
                            ? gapChange(row.unit, row.regionValue, row.worldValue)
                            : undefined;
                        const range = extremes(row, countries);
                        const neutral = row.direction === "neutral";

                        return (
                          <tr key={row.indicatorId} className="h-19 border-t border-border">
                            <td className="min-w-0 ps-5 pe-3">
                              <Link
                                href={`/classements/${row.indicatorId}`}
                                className="block truncate text-caption font-semibold hover:underline"
                              >
                                {t(`indicators.${toMessageKey(row.indicatorId)}`)}
                              </Link>

                              <span className="mt-1 block text-xs font-medium text-foreground-3">
                                {[unitLabels[row.unit], row.year].filter(Boolean).join(", ")}
                              </span>
                            </td>

                            <td className="px-3 text-end whitespace-nowrap">
                              {region ? (
                                <>
                                  <span className="font-mono font-semibold">{region.text}</span>

                                  {region.unit && (
                                    <span className="ms-1 text-xs font-medium text-foreground-3">
                                      {region.unit}
                                    </span>
                                  )}
                                </>
                              ) : (
                                <span className="text-foreground-3">{t("comparePage.na")}</span>
                              )}
                            </td>

                            <td className="px-3 text-end whitespace-nowrap">
                              {world && (
                                <>
                                  <span className="font-mono text-foreground-2">{world.text}</span>

                                  {world.unit && (
                                    <span className="ms-1 text-xs font-medium text-foreground-3">
                                      {world.unit}
                                    </span>
                                  )}
                                </>
                              )}
                            </td>

                            <td className="px-3 text-end">
                              {gap && (
                                <Trend
                                  change={formatChange(
                                    gap,
                                    row.direction,
                                    row.unit,
                                    locale,
                                    t("trend.points"),
                                  )}
                                  labels={trendLabels}
                                />
                              )}
                            </td>

                            <td className="ps-3 pe-5 text-xs whitespace-nowrap">
                              {range &&
                                [
                                  {
                                    label: neutral ? t("region.highest") : t("region.best"),
                                    entry: range.best,
                                  },
                                  {
                                    label: neutral ? t("region.lowest") : t("region.worst"),
                                    entry: range.worst,
                                  },
                                ].map(({ label, entry }) => {
                                  const value = format(row, entry.value);

                                  return (
                                    <div key={label} className="flex h-5.5 items-center gap-2">
                                      <span className="w-16 text-foreground-3">{label}</span>

                                      <Flag iso2={entry.country.country.iso2} className="w-4" />

                                      <span className="min-w-0 flex-1 truncate text-foreground-2">
                                        {nameOf(entry.country.country.code)}
                                      </span>

                                      <b className="font-mono font-semibold">{value?.text}</b>
                                    </div>
                                  );
                                })}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  ))}
                </table>
              </div>

              <p className="border-t border-border px-5 py-3 text-xs text-foreground-3">
                {t("region.scoreNote")}
              </p>
            </article>

            <aside className="flex w-full flex-none flex-col gap-4 xl:w-90">
              <div className="rounded-lg border border-border bg-surface p-4">
                <div className="flex min-h-8 items-center justify-between gap-2">
                  <h2 className="text-base leading-6 font-semibold">{t("region.rankingTitle")}</h2>

                  {rankingRow && (
                    <span className="truncate text-xs font-medium text-foreground-3">
                      {t(`indicators.${toMessageKey(rankingRow.indicatorId)}`)}
                    </span>
                  )}
                </div>

                <ol className="mt-2 list-none p-0">
                  {ranking.map(({ country, value }, index) => {
                    const formatted = rankingRow && format(rankingRow, value);

                    return (
                      <li
                        key={country.country.code}
                        className="flex h-9 items-center gap-2 border-t border-border whitespace-nowrap first:border-t-0"
                      >
                        <span className="w-10 text-caption text-foreground-3">
                          <Rank value={index + 1} />
                        </span>

                        <Flag iso2={country.country.iso2} />

                        <Link
                          href={`/pays/${country.country.code}`}
                          className="min-w-0 flex-1 truncate text-caption font-semibold hover:underline"
                        >
                          {country.displayName}
                        </Link>

                        <span className="font-mono text-caption font-semibold">
                          {formatted?.text}
                        </span>
                      </li>
                    );
                  })}
                </ol>

                <Link
                  href={`/regions/${profile.region.code}/pays`}
                  className="mt-0 flex h-8 items-end text-caption font-semibold text-accent"
                >
                  {t("region.viewAllCountries", { count: countries.length })}
                </Link>
              </div>

              <div className="rounded-lg border border-border bg-surface p-4">
                <div className="flex h-6 items-center justify-between">
                  <h2 className="text-base leading-6 font-semibold">{t("region.newsTitle")}</h2>

                  <Link href="/actualites" className="text-caption font-semibold text-accent">
                    {t("region.newsAll")}
                  </Link>
                </div>

                <div className="mt-2">
                  {news.length === 0 && (
                    <p className="py-3 text-caption text-foreground-3">{t("region.newsEmpty")}</p>
                  )}

                  {news.map((entry) => (
                    <Link
                      key={entry.id}
                      href="/actualites"
                      className="flex min-h-19 items-start gap-2.5 border-t border-border py-2.5 first:border-t-0"
                    >
                      <Flag iso2={entry.iso2} className="mt-px" />

                      <span className="min-w-0">
                        <span className="block text-caption leading-4.5 font-semibold">
                          {entry.text}
                        </span>

                        <span className="flex items-center text-xs font-medium text-foreground-3">
                          {entry.badge}

                          <span
                            className="mx-2 inline-block h-3 w-px bg-border-strong"
                            aria-hidden="true"
                          />

                          {entry.date}
                        </span>
                      </span>
                    </Link>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-border bg-surface p-4">
                <h2 className="text-base leading-6 font-semibold">{t("region.compareTitle")}</h2>

                <p className="mt-1 text-xs font-medium text-foreground-3">
                  {t("region.compareHint")}
                </p>

                <div className="mt-3 flex min-h-18 flex-wrap content-start gap-2">
                  {picks.map((country) => (
                    <span
                      key={country.country.code}
                      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-caption font-medium text-foreground-2"
                    >
                      <Flag iso2={country.country.iso2} className="w-4" />
                      {country.displayName}
                    </span>
                  ))}
                </div>

                <Button asChild className="mt-3 w-full font-semibold">
                  <Link
                    href={`/comparer?pays=${picks.map((country) => country.country.code).join(",")}`}
                  >
                    {t("region.compareButton", { count: picks.length })}
                  </Link>
                </Button>
              </div>

              <div className="rounded-lg border border-border bg-surface p-4">
                <div className="flex items-baseline justify-between">
                  <h2 className="text-base leading-6 font-semibold">{t("region.incomeTitle")}</h2>

                  <span className="text-xs font-medium text-foreground-3">
                    {t("region.countryCount", { count: countries.length })}
                  </span>
                </div>

                <div
                  className="mt-3 flex h-2.5 overflow-hidden rounded-full"
                  role="img"
                  aria-label={t("region.incomeAlt", {
                    count: countries.length,
                    parts: income.map((group) => `${group.name} ${group.count}`).join(", "),
                  })}
                >
                  {income.map((group) => (
                    <i
                      key={group.name}
                      className={`block h-full ${group.tone}`}
                      style={{ width: `${(group.count / countries.length) * PERCENT}%` }}
                    />
                  ))}
                </div>

                <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-xs whitespace-nowrap text-foreground-2">
                  {income.map((group) => (
                    <span key={group.name} className="flex items-center gap-1.5">
                      <i className={`size-2 flex-none rounded-xs ${group.tone}`} />

                      <span className="truncate">{group.name}</span>

                      <b className="ms-auto font-mono font-semibold">{group.count}</b>
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-border bg-surface p-4">
                <h2 className="h-6 text-base leading-6 font-semibold">{t("region.othersTitle")}</h2>

                <div className="mt-2">
                  {regions.map((region) => (
                    <Link
                      key={region.code}
                      href={`/regions/${region.code}`}
                      className="flex h-9 items-center gap-2 border-t border-border whitespace-nowrap first:border-t-0"
                    >
                      <span
                        className={`min-w-0 flex-1 truncate text-caption ${
                          region.code === profile.region.code ? "font-semibold" : ""
                        }`}
                      >
                        {region.name}
                      </span>

                      <span className="font-mono text-caption text-foreground-2">
                        {region.countryCount}
                      </span>

                      <ChevronRight
                        className="size-3.5 text-foreground-3 rtl:rotate-180"
                        aria-hidden="true"
                      />
                    </Link>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </PageShell>
  );
}

import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import type { CountryProfile } from "@merid/application";
import { INDICATORS } from "@merid/domain";

import { wrapClass } from "@/components/button-classes";
import { CompareIndicatorSelect } from "@/components/compare-indicator-select";
import { ComparePicker } from "@/components/compare-picker";
import { Flag } from "@/components/flag";
import { PageShell } from "@/components/page-shell";
import { Rank } from "@/components/rank";
import { Trend } from "@/components/trend";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { loadCountriesOverview, loadCountryProfile } from "@/lib/container";
import { COMPARE_PERIODS, MAX_COMPARED, buildCompareChart } from "@/lib/compare-view";
import type { ComparePeriod } from "@/lib/compare-view";
import { formatChange, formatValue, joinValue, toMessageKey } from "@/lib/format";
import { buildCountryNamer, buildTrendLabels, buildUnitLabels } from "@/lib/labels";
import { SERIES_BG, SERIES_TEXT } from "@/lib/series-colors";
import { cn } from "@/lib/utils";

const DEFAULT_INDICATOR = "SP.DYN.LE00.IN";
const DEFAULT_PERIOD: ComparePeriod = 10;
const GRID_LINES = 6;

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ pays?: string; indicateur?: string; periode?: string }>;
};

function parseCodes(raw: string | undefined): string[] {
  const codes = (raw ?? "")
    .split(",")
    .map((code) => code.trim().toUpperCase())
    .filter((code) => /^[A-Z]{3}$/.test(code));

  return [...new Set(codes)].slice(0, MAX_COMPARED);
}

function parsePeriod(raw: string | undefined): ComparePeriod {
  return COMPARE_PERIODS.find((period) => String(period) === raw) ?? DEFAULT_PERIOD;
}

export default async function ComparePage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const query = await searchParams;
  const codes = parseCodes(query.pays);
  const period = parsePeriod(query.periode);
  const [t, overview] = await Promise.all([getTranslations(), loadCountriesOverview()]);

  if (!overview) {
    return (
      <PageShell locale={locale}>
        <p className={`${wrapClass} py-24 text-center text-foreground-3`}>{t("home.empty")}</p>
      </PageShell>
    );
  }

  const countryName = buildCountryNamer(locale);
  const unitLabels = buildUnitLabels(t);
  const trendLabels = buildTrendLabels(t);
  const options = overview.countries
    .map((summary) => ({
      code: summary.country.code,
      iso2: summary.country.iso2,
      name: countryName(summary.country.iso2, summary.country.name),
    }))
    .toSorted((left, right) => left.name.localeCompare(right.name, locale));
  const loaded = (await Promise.all(codes.map((code) => loadCountryProfile(code)))).filter(
    (profile): profile is CountryProfile => profile !== undefined,
  );
  const profiles = loaded.map((profile) => ({
    profile,
    name: countryName(profile.country.iso2, profile.country.name),
  }));
  const selected = profiles.map(({ profile, name }) => ({
    code: profile.country.code,
    iso2: profile.country.iso2,
    name,
  }));
  const indicatorOptions = overview.indicators.map((indicator) => ({
    id: indicator.id,
    name: t(`indicators.${toMessageKey(indicator.id)}`),
  }));
  const indicator =
    INDICATORS.find((candidate) => candidate.id === query.indicateur) ??
    INDICATORS.find((candidate) => candidate.id === DEFAULT_INDICATOR) ??
    INDICATORS[0];
  if (!indicator) notFound();

  const indicatorName = t(`indicators.${toMessageKey(indicator.id)}`);
  const chart = buildCompareChart(t, locale, indicator, profiles, period, unitLabels);
  const format = (value: number) =>
    joinValue(formatValue(value, indicator.unit, indicator.decimals, locale, unitLabels));
  const extra = {
    ...(query.indicateur ? { indicateur: query.indicateur } : {}),
    ...(query.periode ? { periode: query.periode } : {}),
  };
  const periodHref = (candidate: ComparePeriod) => ({
    pathname: "/comparer" as const,
    query: {
      ...(codes.length > 0 ? { pays: codes.join(",") } : {}),
      ...(query.indicateur ? { indicateur: query.indicateur } : {}),
      periode: String(candidate),
    },
  });
  const rows = chart?.rows ?? [];
  const lead = rows[0];
  const cols = {
    country: "min-w-0 flex-1",
    value: "w-35",
    rank: "w-25",
    trend: "w-27.5",
    gap: "w-37.5",
  };

  return (
    <PageShell locale={locale}>
      <section className="pt-8">
        <div className={wrapClass}>
          <div className="flex items-start justify-between gap-8">
            <div className="min-w-0">
              <h1 className="text-display font-bold leading-10 tracking-tight">
                {t("comparePage.title")}
              </h1>

              <p className="mt-1 text-caption text-foreground-3">
                {t("comparePage.subtitle", { count: MAX_COMPARED })}
              </p>

              <ComparePicker
                selected={selected}
                options={options}
                max={MAX_COMPARED}
                extra={extra}
                labels={{
                  add: t("comparePage.add"),
                  remove: t("comparePage.remove"),
                  full: t("comparePage.full", { count: MAX_COMPARED }),
                }}
              />
            </div>

            <CompareIndicatorSelect
              value={indicator.id}
              options={indicatorOptions}
              codes={codes}
              period={query.periode}
              label={t("comparePage.indicator")}
            />
          </div>

          {!chart || !lead ? (
            <p className="mt-8 flex h-14 items-center rounded-lg border border-dashed border-border-strong px-4 font-semibold text-foreground-2">
              {t("comparePage.hint")}
            </p>
          ) : (
            <>
              <article className="relative mt-6 mb-6 flex flex-col rounded-xl border border-border bg-surface px-6 py-5">
                <div className="flex h-8 items-center justify-between">
                  <h2 className="text-base font-semibold">
                    {t("comparePage.chartTitle", { indicator: indicatorName, period })}
                  </h2>

                  <div className="flex items-center gap-4 text-xs text-foreground-2">
                    <span className="flex items-center gap-1.5">
                      <b className="size-2.5 rounded-full border-2 border-foreground-3" />
                      {chart.startYear}
                    </span>

                    <span className="flex items-center gap-1.5">
                      <b className="size-2.5 rounded-full bg-foreground-3" />
                      {chart.endYear}
                    </span>

                    {chart.band && (
                      <span className="flex items-center gap-1.5">
                        <i className="h-2.5 w-3.5 rounded-xs border-x border-dashed border-border-strong bg-foreground/5" />
                        {t("comparePage.band")}
                      </span>
                    )}
                  </div>
                </div>

                {rows.length > 1 && lead.gain && (
                  <p className="mt-2 text-caption text-foreground-2">
                    {t("comparePage.summary", {
                      country: lead.name,
                      gain: lead.gain.text,
                      period,
                    })}
                  </p>
                )}

                <div
                  className="mt-4"
                  role="img"
                  aria-label={t("comparePage.chartAlt", { indicator: indicatorName })}
                >
                  <div className="flex h-7 items-center gap-4 px-3 text-xs font-medium text-foreground-3">
                    <span className="w-55 flex-none">{t("comparePage.country")}</span>
                    <span className="flex-1" />
                    <span className="w-34 flex-none text-end">
                      {t("comparePage.gain", { period })}
                    </span>
                  </div>

                  {rows.map((row) => (
                    <div
                      key={row.code}
                      className={cn(
                        "flex h-14 items-center gap-4 border-t border-border px-3",
                        row.colorIndex === 0 && "rounded-lg border-t-transparent bg-accent/7",
                      )}
                    >
                      <span className="flex w-55 flex-none items-center gap-2.5 font-semibold">
                        <Flag iso2={row.iso2} className="w-6" />
                        <span className="min-w-0 truncate">{row.name}</span>
                      </span>

                      <div
                        className={cn(
                          "relative h-full flex-1",
                          SERIES_TEXT[row.colorIndex % SERIES_TEXT.length],
                        )}
                      >
                        {Array.from({ length: GRID_LINES }, (_, index) => (
                          <span
                            key={index}
                            className="absolute inset-y-0 border-s border-dashed border-grid"
                            style={{ left: `${(index * 100) / (GRID_LINES - 1)}%` }}
                          />
                        ))}

                        {chart.band && (
                          <span
                            className="absolute inset-y-0 border-x border-dashed border-border-strong bg-foreground/4"
                            style={{ left: `${chart.band.left}%`, width: `${chart.band.width}%` }}
                          />
                        )}

                        {row.from !== undefined && (
                          <>
                            <span
                              className="absolute top-8 h-1.5 rounded-sm bg-linear-to-r from-current/20 to-current"
                              style={{
                                left: `${Math.min(row.from, row.to)}%`,
                                width: `${Math.abs(row.to - row.from)}%`,
                              }}
                            />

                            <span
                              className="absolute top-7.75 size-2.5 -translate-x-1/2 rounded-full border-2 border-current bg-surface"
                              style={{ left: `${row.from}%` }}
                            />

                            <span
                              className="absolute top-2 -translate-x-1/2 font-mono text-xs whitespace-nowrap text-foreground-3"
                              style={{ left: `${row.from}%` }}
                            >
                              {row.startLabel}
                            </span>
                          </>
                        )}

                        <span
                          className="absolute top-7 size-3.5 -translate-x-1/2 rounded-full bg-current ring-3 ring-surface"
                          style={{ left: `${row.to}%` }}
                        />

                        <span
                          className="absolute top-2 -translate-x-1/2 font-mono text-caption font-semibold whitespace-nowrap text-foreground"
                          style={{ left: `${row.to}%` }}
                        >
                          {row.endLabel}
                        </span>
                      </div>

                      <span className="flex w-34 flex-none flex-col items-end gap-1">
                        {row.gain ? (
                          <Trend change={row.gain} labels={trendLabels} />
                        ) : (
                          <span className="text-foreground-3">{t("comparePage.na")}</span>
                        )}

                        {row.rank !== undefined && (
                          <span className="text-xs font-medium text-foreground-3">
                            <Rank value={row.rank} /> {t("comparePage.worldRank")}
                          </span>
                        )}
                      </span>
                    </div>
                  ))}

                  {chart.benchmarks.length > 0 && (
                    <div className="flex h-7 items-end border-t border-border px-3 pb-1 text-xs font-semibold text-foreground-3">
                      {t("comparePage.benchmarks")}
                    </div>
                  )}

                  {chart.benchmarks.map((benchmark) => (
                    <div
                      key={benchmark.id}
                      className="flex h-11 items-center gap-4 px-3 text-foreground-3"
                    >
                      <span className="w-55 flex-none font-medium text-foreground-2">
                        {benchmark.id === "world"
                          ? t("comparePage.world")
                          : (profiles[0]?.profile.regionName ?? "")}
                      </span>

                      <div className="relative h-full flex-1">
                        <span
                          className="absolute top-4.5 size-3 -translate-x-1/2 rounded-full bg-foreground-3 ring-3 ring-surface"
                          style={{ left: `${benchmark.to}%` }}
                        />

                        <span
                          className="absolute top-0 -translate-x-1/2 font-mono text-xs whitespace-nowrap text-foreground-2"
                          style={{ left: `${benchmark.to}%` }}
                        >
                          {benchmark.endLabel}
                        </span>
                      </div>

                      <span className="w-34 flex-none" />
                    </div>
                  ))}

                  <div className="flex h-8 items-start gap-4 border-t border-border px-3">
                    <span className="w-55 flex-none" />

                    <div className="relative h-full flex-1">
                      {chart.axis.map((tick) => (
                        <span
                          key={tick.label}
                          className="absolute top-2 -translate-x-1/2 font-mono text-micro leading-4 whitespace-nowrap text-foreground-3"
                          style={{ left: `${tick.left}%` }}
                        >
                          {tick.label}
                        </span>
                      ))}
                    </div>

                    <span className="w-34 flex-none" />
                  </div>
                </div>

                {rows.length === 1 && (
                  <div className="mt-4 flex h-14 items-center gap-2.5 rounded-lg border border-dashed border-border-strong px-4">
                    <span className="font-semibold">
                      {t("comparePage.soloHint", { count: MAX_COMPARED - 1 })}
                    </span>
                  </div>
                )}

                <div className="mt-4 flex items-center justify-between">
                  <span className="text-xs font-medium text-foreground-3">
                    {t("comparePage.source")}
                  </span>

                  <div
                    className="inline-flex gap-0.5"
                    role="group"
                    aria-label={t("comparePage.period")}
                  >
                    {COMPARE_PERIODS.map((candidate) => (
                      <Link
                        key={candidate}
                        href={periodHref(candidate)}
                        aria-current={candidate === period ? "true" : undefined}
                        className="flex h-7 items-center rounded-md px-2.5 text-xs font-semibold text-foreground-3 hover:text-foreground aria-current:bg-muted aria-current:text-foreground"
                      >
                        {t("comparePage.years", { count: candidate })}
                      </Link>
                    ))}
                  </div>
                </div>
              </article>

              <div
                className="overflow-x-auto rounded-xl border border-border bg-surface"
                role="table"
                aria-label={t("comparePage.tableLabel")}
              >
                <div
                  className="flex h-10 min-w-200 items-center gap-3 bg-subtle px-4 text-xs font-semibold text-foreground-3"
                  role="row"
                >
                  <span className={cols.country}>{t("comparePage.country")}</span>
                  <span className={cn(cols.value, "text-end")}>{t("comparePage.value")}</span>
                  <span className={cn(cols.rank, "text-end")}>{t("comparePage.rank")}</span>
                  <span className={cn(cols.trend, "text-end")}>{t("comparePage.oneYear")}</span>
                  <span className={cn(cols.trend, "text-end")}>{t("comparePage.fiveYears")}</span>
                  <span className={cn(cols.trend, "text-end")}>{t("comparePage.tenYears")}</span>
                  <span className={cn(cols.gap, "text-end")}>
                    {t("comparePage.gap", { code: lead.code })}
                  </span>
                </div>

                {rows.map((row) => {
                  const trendOf = (value: typeof row.entry.change1y) =>
                    value &&
                    formatChange(
                      value,
                      indicator.direction,
                      indicator.unit,
                      locale,
                      t("trend.points"),
                    );
                  const cells = [
                    trendOf(row.entry.change1y),
                    trendOf(row.entry.change5y),
                    trendOf(row.entry.change10y),
                  ];
                  const gap = row.entry.value - lead.entry.value;

                  return (
                    <div
                      key={row.code}
                      className="flex h-13 min-w-200 items-center gap-3 border-t border-border px-4 hover:bg-subtle"
                      role="row"
                    >
                      <Link
                        href={`/pays/${row.code}`}
                        className={cn(
                          cols.country,
                          "flex items-center gap-2.5 font-semibold hover:underline",
                        )}
                      >
                        <span
                          className={cn(
                            "size-2 rounded-full",
                            SERIES_BG[row.colorIndex % SERIES_BG.length],
                          )}
                          aria-hidden="true"
                        />
                        <Flag iso2={row.iso2} className="w-6" />
                        {row.name}
                      </Link>

                      <span className={cn(cols.value, "text-end")}>
                        <span className="font-mono font-semibold">{row.endLabel}</span>{" "}
                        <span className="text-xs font-medium text-foreground-3">
                          {row.entry.year}
                        </span>
                      </span>

                      <span className={cn(cols.rank, "text-end font-mono text-foreground-2")}>
                        {row.rank === undefined ? t("comparePage.na") : <Rank value={row.rank} />}
                      </span>

                      {cells.map((cell, index) => (
                        <span key={index} className={cn(cols.trend, "flex justify-end")}>
                          {cell ? (
                            <Trend change={cell} labels={trendLabels} />
                          ) : (
                            <span className="text-foreground-3">{t("comparePage.na")}</span>
                          )}
                        </span>
                      ))}

                      <span className={cn(cols.gap, "text-end font-mono text-foreground-2")}>
                        {row.code === lead.code
                          ? ""
                          : `${gap > 0 ? "+" : gap < 0 ? "−" : ""}${format(Math.abs(gap))}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </section>
    </PageShell>
  );
}

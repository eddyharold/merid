import { ChevronRight } from "lucide-react";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import type { Change } from "@merid/application";

import { wrapClass } from "@/components/button-classes";
import { CountriesGrid } from "@/components/countries-grid";
import { PageShell } from "@/components/page-shell";
import { Trend } from "@/components/trend";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { loadRegionCodes, loadRegionProfile } from "@/lib/container";
import { buildGridLabels } from "@/lib/countries-labels";
import { buildCountryRows } from "@/lib/countries-view";
import { formatChange, formatValue, joinValue, toMessageKey } from "@/lib/format";
import { buildCountryNamer, buildTrendLabels, buildUnitLabels } from "@/lib/labels";

const PREVIEW_ROWS = 11;
const PERCENT = 100;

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

export default async function RegionPage({ params }: { params: Promise<Params> }) {
  const { locale, region: regionCode } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, profile] = await Promise.all([getTranslations(), loadRegionProfile(regionCode)]);
  if (!profile) notFound();

  const unitLabels = buildUnitLabels(t);
  const trendLabels = buildTrendLabels(t);
  const rows = buildCountryRows(profile.countries, buildCountryNamer(locale));
  const scored = profile.indicators.filter((row) => row.isBetter !== undefined);
  const better = scored.filter((row) => row.isBetter).length;
  const stats = [
    [t("region.stats.countries"), String(rows.length)],
    [t("region.stats.indicators"), String(profile.indicators.length)],
    [t("region.stats.better"), `${better} / ${scored.length}`],
  ];

  return (
    <PageShell locale={locale}>
      <section className="pt-8">
        <div className={wrapClass}>
          <nav
            className="flex items-center gap-1.5 text-caption text-foreground-3"
            aria-label={t("region.breadcrumb")}
          >
            <Link href="/pays" className="hover:text-foreground">
              {t("region.breadcrumb")}
            </Link>
            <ChevronRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
            <span className="text-foreground">{profile.region.name}</span>
          </nav>

          <h1 className="mt-2 text-display font-bold leading-10 tracking-tight">
            {profile.region.name}
          </h1>

          <dl className="mt-5 grid grid-cols-3 rounded-lg border border-border bg-surface">
            {stats.map(([label, value]) => (
              <div
                key={label}
                className="flex flex-col gap-1 border-s border-border p-4 first:border-s-0"
              >
                <dt className="text-xs font-medium text-foreground-3">{label}</dt>
                <dd className="m-0 font-mono text-xl font-semibold leading-7">{value}</dd>
              </div>
            ))}
          </dl>

          <h2 className="mt-8 text-xl font-semibold leading-7 tracking-tight">
            {t("region.indicatorsTitle")}
          </h2>
          <p className="mt-1 mb-3 text-xs text-foreground-3">{t("region.indicatorsNote")}</p>

          <div className="overflow-x-auto rounded-lg border border-border bg-surface">
            <table className="w-full min-w-160 text-start">
              <thead>
                <tr className="h-10 bg-subtle text-start text-sm font-semibold text-foreground-3">
                  <th className="px-4 text-start font-semibold">{t("region.columns.indicator")}</th>
                  <th className="px-4 text-end font-semibold">{t("region.columns.year")}</th>
                  <th className="px-4 text-end font-semibold">{t("region.columns.region")}</th>
                  <th className="px-4 text-end font-semibold">{t("region.columns.world")}</th>
                  <th className="px-4 text-end font-semibold">{t("region.columns.gap")}</th>
                </tr>
              </thead>

              <tbody>
                {profile.indicators.map((row) => {
                  const format = (value: number | undefined) =>
                    value === undefined
                      ? "n.d."
                      : joinValue(formatValue(value, row.unit, row.decimals, locale, unitLabels));
                  const gap =
                    row.regionValue !== undefined && row.worldValue !== undefined
                      ? gapChange(row.unit, row.regionValue, row.worldValue)
                      : undefined;

                  return (
                    <tr key={row.indicatorId} className="h-12 border-t border-border">
                      <td className="px-4">
                        <Link
                          href={`/classements/${row.indicatorId}`}
                          className="font-medium hover:underline"
                        >
                          {t(`indicators.${toMessageKey(row.indicatorId)}`)}
                        </Link>
                      </td>
                      <td className="px-4 text-end font-mono text-foreground-2">{row.year}</td>
                      <td className="px-4 text-end font-mono font-semibold tabular-nums">
                        {format(row.regionValue)}
                      </td>
                      <td className="px-4 text-end font-mono tabular-nums text-foreground-2">
                        {format(row.worldValue)}
                      </td>
                      <td className="px-4 text-end">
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
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-8 mb-3 flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-xl font-semibold leading-7 tracking-tight">
              {t("region.countriesTitle")}
            </h2>

            {rows.length > PREVIEW_ROWS && (
              <Link
                href={`/regions/${profile.region.code}/pays`}
                className="inline-flex items-center gap-1 text-caption font-semibold text-accent"
              >
                {t("region.viewCountries", { count: rows.length })}
                <ChevronRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
              </Link>
            )}
          </div>

          <CountriesGrid
            rows={rows.slice(0, PREVIEW_ROWS)}
            scope="region"
            showRegion={false}
            labels={buildGridLabels(t, profile.indicators.length)}
          />
        </div>
      </section>
    </PageShell>
  );
}

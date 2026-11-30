import { ChevronRight, Info } from "lucide-react";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { wrapClass } from "@/components/button-classes";
import { PageShell } from "@/components/page-shell";
import { RegionCountriesTable } from "@/components/region-countries-table";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { loadCountriesOverview, loadRegionCodes, loadRegionProfile } from "@/lib/container";
import { buildCountsByNumber } from "@/lib/countries-labels";
import { buildCountryRows, sortIncomeNames } from "@/lib/countries-view";
import { buildCountryNamer } from "@/lib/labels";

const MIN_COVERAGE_NUMERATOR = 12;
const MIN_COVERAGE_DENOMINATOR = 17;
const ALL = "all";

type Params = { locale: string; region: string };

export async function generateStaticParams() {
  const codes = await loadRegionCodes();

  return routing.locales.flatMap((locale) => codes.map((region) => ({ locale, region })));
}

export default async function RegionCountriesPage({ params }: { params: Promise<Params> }) {
  const { locale, region: regionCode } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, profile, overview] = await Promise.all([
    getTranslations(),
    loadRegionProfile(regionCode),
    loadCountriesOverview(),
  ]);
  if (!profile) notFound();

  const rows = buildCountryRows(profile.countries, buildCountryNamer(locale)).map((row) => ({
    ...row,
    regionRankText:
      row.regionRank === undefined ? "" : t("countries.ordinal", { rank: row.regionRank }),
    worldRankText:
      row.globalRank === undefined ? "" : t("countries.ordinal", { rank: row.globalRank }),
    addLabel: t("region.watchAddNamed", { name: row.name }),
    removeLabel: t("region.watchRemoveNamed", { name: row.name }),
  }));
  const incomeNames = sortIncomeNames(
    rows.map((row) => row.incomeName),
    locale,
  );
  const incomeOptions = [
    { value: ALL, label: t("countries.incomeFilter", { income: t("countries.incomeAll") }) },
    ...incomeNames.map((name) => ({
      value: name,
      label: t("countries.incomeFilter", { income: name }),
    })),
  ];
  const oriented = (overview?.indicators ?? []).filter(
    (indicator) => indicator.direction !== "neutral",
  ).length;
  const ranked = (overview?.countries ?? []).filter(
    (country) => country.globalRank !== undefined,
  ).length;
  const minimum = Math.ceil((oriented * MIN_COVERAGE_NUMERATOR) / MIN_COVERAGE_DENOMINATOR);

  return (
    <PageShell locale={locale}>
      <section className="pt-8">
        <div className={wrapClass}>
          <nav
            className="mb-3 flex h-6 items-center gap-1.5 text-caption text-foreground-3"
            aria-label={t("region.breadcrumb")}
          >
            <Link href="/pays" className="hover:text-foreground">
              {t("nav.countries")}
            </Link>

            <ChevronRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />

            <Link href={`/regions/${profile.region.code}`} className="hover:text-foreground">
              {profile.region.name}
            </Link>

            <ChevronRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />

            <span className="text-foreground">{t("region.crumbAll")}</span>
          </nav>

          <div className="flex min-h-18 items-start justify-between gap-6">
            <div>
              <h1 className="text-display font-bold leading-10 tracking-tight">
                {t("region.groupTitle", { region: profile.region.name, count: rows.length })}
              </h1>

              <p className="mt-1 text-caption text-foreground-3">{t("region.groupLede")}</p>
            </div>

            <div className="flex flex-none items-center gap-2">
              <Link
                href="/methode"
                className="me-2 flex items-center gap-1.5 font-semibold whitespace-nowrap"
              >
                <Info className="size-4 text-foreground-3" aria-hidden="true" />
                {t("countries.rankHow")}
              </Link>

              <Button asChild variant="outline" className="px-3.5 font-semibold">
                <Link href={`/regions/${profile.region.code}`}>{t("region.regionPage")}</Link>
              </Button>
            </div>
          </div>

          <RegionCountriesTable
            rows={rows}
            incomeOptions={incomeOptions}
            locale={locale}
            labels={{
              tableLabel: t("region.groupTitle", {
                region: profile.region.name,
                count: rows.length,
              }),
              searchLabel: t("countries.searchLabel"),
              searchPlaceholder: t("region.searchIn", { count: rows.length }),
              empty: t("countries.empty"),
              incomeLabel: t("countries.incomeLabel"),
              watchFilter: t("countries.watchFilter"),
              sortLabel: t("countries.sortLabel"),
              sortByRank: t("countries.sortByRank"),
              sortByName: t("countries.sortByName"),
              count: buildCountsByNumber(t, "countries.countryCount", rows.length),
              columns: {
                country: t("region.groupColumns.country"),
                income: t("region.groupColumns.income"),
                regionRank: t("region.groupColumns.regionRank"),
                worldRank: t("region.groupColumns.worldRank"),
                coverage: t("region.groupColumns.coverage"),
                list: t("region.groupColumns.list"),
              },
            }}
          />

          <p className="mt-3 text-xs text-foreground-3">
            {t("region.groupNote", { min: minimum, oriented, ranked })}
          </p>
        </div>
      </section>
    </PageShell>
  );
}

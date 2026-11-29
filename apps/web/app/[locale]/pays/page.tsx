import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { wrapClass } from "@/components/button-classes";
import { CountriesBrowser } from "@/components/countries-browser";
import { PageShell } from "@/components/page-shell";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { loadCountriesOverview } from "@/lib/container";
import { buildCountryRows, sortByRank } from "@/lib/countries-view";
import { buildCountsByNumber, buildGridLabels } from "@/lib/countries-labels";
import { buildCountryNamer } from "@/lib/labels";

const PREVIEW_ROWS = 11;

export default async function CountriesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, overview] = await Promise.all([getTranslations(), loadCountriesOverview()]);

  if (!overview) {
    return (
      <PageShell locale={locale}>
        <p className={`${wrapClass} py-24 text-center text-foreground-3`}>{t("home.empty")}</p>
      </PageShell>
    );
  }

  const rows = buildCountryRows(overview.countries, buildCountryNamer(locale));
  const groups = overview.regions.map((region) => {
    const members = sortByRank(
      rows.filter((row) => row.regionCode === region.code),
      "region",
      locale,
    );

    return {
      code: region.code,
      name: region.name,
      total: members.length,
      href: `/regions/${region.code}/pays`,
      rows: members,
    };
  });

  return (
    <PageShell locale={locale}>
      <section className="pt-8">
        <div className={wrapClass}>
          <h1 className="text-display font-bold leading-10 tracking-tight">
            {t("countries.title")}
          </h1>
          <p className="mt-1 text-caption text-foreground-3">{t("countries.subtitle")}</p>

          <p className="mt-1 mb-6 text-xs text-foreground-3">
            <Link href="/methode" className="underline">
              {t("countries.rankNote")}
            </Link>
          </p>

          <CountriesBrowser
            groups={groups}
            previewRows={PREVIEW_ROWS}
            gridLabels={buildGridLabels(t, overview.indicators.length)}
            labels={{
              searchLabel: t("countries.searchLabel"),
              searchPlaceholder: t("countries.searchPlaceholder"),
              empty: t("countries.empty"),
              countryCounts: buildCountsByNumber(t, "countries.countryCount", rows.length),
              viewAll: buildCountsByNumber(t, "countries.viewAll", rows.length),
            }}
          />
        </div>
      </section>
    </PageShell>
  );
}

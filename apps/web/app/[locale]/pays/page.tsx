import { Info } from "lucide-react";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { wrapClass } from "@/components/button-classes";
import { CountriesBrowser } from "@/components/countries-browser";
import { PageShell } from "@/components/page-shell";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { loadCountriesOverview } from "@/lib/container";
import { buildCountryRows, sortByRank, sortIncomeNames } from "@/lib/countries-view";
import { buildCountsByNumber } from "@/lib/countries-labels";
import { buildCountryNamer } from "@/lib/labels";

const PREVIEW_ROWS = 11;
const ALL = "all";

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
    ).map((row) => ({
      ...row,
      rankText:
        row.regionRank === undefined ? "" : t("countries.ordinal", { rank: row.regionRank }),
    }));

    return {
      code: region.code,
      name: region.name,
      total: members.length,
      href: `/regions/${region.code}/pays`,
      rows: members,
    };
  });
  const incomeNames = sortIncomeNames(
    rows.map((row) => row.incomeName),
    locale,
  );
  const incomeOptions = [
    {
      value: ALL,
      label: t("countries.incomeFilter", { income: t("countries.incomeAll") }),
    },
    ...incomeNames.map((name) => ({
      value: name,
      label: t("countries.incomeFilter", { income: name }),
    })),
  ];

  return (
    <PageShell locale={locale}>
      <section className="pt-8">
        <div className={wrapClass}>
          <div className="flex min-h-18 items-start justify-between gap-6">
            <div>
              <h1 className="text-display font-bold leading-10 tracking-tight">
                {t("countries.title")}
              </h1>

              <p className="mt-1 text-caption text-foreground-3">
                {t("countries.lede", { count: rows.length })}
              </p>
            </div>

            <Link
              href="/methode"
              className="flex flex-none items-center gap-1.5 font-semibold whitespace-nowrap"
            >
              <Info className="size-4 text-foreground-3" aria-hidden="true" />
              {t("countries.rankHow")}
            </Link>
          </div>

          <CountriesBrowser
            groups={groups}
            previewRows={PREVIEW_ROWS}
            incomeOptions={incomeOptions}
            locale={locale}
            labels={{
              searchLabel: t("countries.searchLabel"),
              searchPlaceholder: t("countries.searchPlaceholder"),
              empty: t("countries.empty"),
              incomeLabel: t("countries.incomeLabel"),
              watchFilter: t("countries.watchFilter"),
              sortLabel: t("countries.sortLabel"),
              sortByName: t("countries.sortByName"),
              sortByRank: t("countries.sortByRank"),
              stripLabel: t("countries.stripLabel"),
              stripNext: t("countries.stripNext"),
              inGroup: t("countries.inGroup"),
              inList: t("countries.inList"),
              regionPage: t("countries.regionPage"),
              showAll: t("countries.showAll"),
              countryCounts: buildCountsByNumber(t, "countries.countryCount", rows.length),
              others: Object.fromEntries(
                Array.from({ length: rows.length + 1 }, (_, count) => [
                  String(count),
                  t("countries.others", { count }),
                ]),
              ),
            }}
          />
        </div>
      </section>
    </PageShell>
  );
}

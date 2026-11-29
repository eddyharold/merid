import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { wrapClass } from "@/components/button-classes";
import { PageShell } from "@/components/page-shell";
import { WatchlistView } from "@/components/watchlist-view";
import { routing } from "@/i18n/routing";
import { loadCountriesOverview } from "@/lib/container";
import { buildGridLabels } from "@/lib/countries-labels";
import { buildCountryRows, sortByRank } from "@/lib/countries-view";
import { buildCountryNamer } from "@/lib/labels";

export default async function WatchlistPage({ params }: { params: Promise<{ locale: string }> }) {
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

  const rows = sortByRank(
    buildCountryRows(overview.countries, buildCountryNamer(locale)),
    "world",
    locale,
  );

  return (
    <PageShell locale={locale}>
      <section className="pt-8">
        <div className={wrapClass}>
          <h1 className="text-display font-bold leading-10 tracking-tight">
            {t("watchlistPage.title")}
          </h1>
          <p className="mt-1 mb-6 text-caption text-foreground-3">{t("watchlistPage.subtitle")}</p>

          <WatchlistView
            rows={rows}
            gridLabels={buildGridLabels(t, overview.indicators.length)}
            labels={{
              empty: t("watchlistPage.empty"),
              browse: t("watchlistPage.browse"),
              compare: t("watchlistPage.compare"),
            }}
          />
        </div>
      </section>
    </PageShell>
  );
}

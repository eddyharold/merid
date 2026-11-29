import { ChevronRight } from "lucide-react";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { wrapClass } from "@/components/button-classes";
import { CountriesGrid } from "@/components/countries-grid";
import { PageShell } from "@/components/page-shell";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { loadRegionCodes, loadRegionProfile } from "@/lib/container";
import { buildGridLabels } from "@/lib/countries-labels";
import { buildCountryRows } from "@/lib/countries-view";
import { buildCountryNamer } from "@/lib/labels";

type Params = { locale: string; region: string };

export async function generateStaticParams() {
  const codes = await loadRegionCodes();

  return routing.locales.flatMap((locale) => codes.map((region) => ({ locale, region })));
}

export default async function RegionCountriesPage({ params }: { params: Promise<Params> }) {
  const { locale, region: regionCode } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, profile] = await Promise.all([getTranslations(), loadRegionProfile(regionCode)]);
  if (!profile) notFound();

  const rows = buildCountryRows(profile.countries, buildCountryNamer(locale));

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
            <Link href={`/regions/${profile.region.code}`} className="hover:text-foreground">
              {profile.region.name}
            </Link>
          </nav>

          <h1 className="mt-2 text-display font-bold leading-10 tracking-tight">
            {profile.region.name}
          </h1>
          <p className="mt-1 mb-6 text-caption text-foreground-3">{t("region.allCountries")}</p>

          <CountriesGrid
            rows={rows}
            scope="region"
            showRegion={false}
            labels={buildGridLabels(t, profile.indicators.length)}
          />
        </div>
      </section>
    </PageShell>
  );
}

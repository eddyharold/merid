import { ChevronRight, Share } from "lucide-react";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import type { CountryProfile } from "@merid/application";
import { THEME_IDS } from "@merid/domain";
import type { ThemeId, Unit } from "@merid/domain";

import { wrapClass } from "@/components/button-classes";
import { CountryIndicators } from "@/components/country-indicators";
import { CountryOverview } from "@/components/country-overview";
import { Flag } from "@/components/flag";
import { Button } from "@/components/ui/button";
import { PageShell } from "@/components/page-shell";
import { WatchButton } from "@/components/watch-button";
import { Separator } from "@/components/separator";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { loadCountryCodes, loadCountryProfile } from "@/lib/container";
import { buildIndicatorRows, buildKeyViews } from "@/lib/country-view";
import { formatValue, joinValue } from "@/lib/format";
import { describeNews } from "@/lib/news-view";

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

const cardClass = "rounded-lg border border-border bg-surface p-5";
const MS_PER_DAY = 86_400_000;

type Params = { locale: string; iso3: string };

export async function generateStaticParams() {
  const codes = await loadCountryCodes();

  return routing.locales.flatMap((locale) => codes.map((iso3) => ({ locale, iso3 })));
}

export default async function CountryPage({ params }: { params: Promise<Params> }) {
  const { locale, iso3 } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, profile] = await Promise.all([getTranslations(), loadCountryProfile(iso3)]);
  if (!profile) notFound();

  const display = new Intl.DisplayNames([locale], { type: "region" });
  const countryName = (iso2: string | undefined, fallback: string) => {
    try {
      return iso2 ? (display.of(iso2) ?? fallback) : fallback;
    } catch {
      return fallback;
    }
  };

  const unitLabels = Object.fromEntries(UNITS.map((unit) => [unit, t(`units.${unit}`)])) as Record<
    Unit,
    string
  >;
  const trendLabels = {
    fav: t("trend.favorable"),
    unfav: t("trend.unfavorable"),
    flat: t("trend.neutral"),
  };

  const name = countryName(profile.country.iso2, profile.country.name);
  const labels = {
    unitLabels,
    pointsLabel: t("trend.points"),
    indicatorName: (key: string) => t(`indicators.${key}`),
    describeChart: (values: {
      indicator: string;
      from: number;
      to: number;
      start: string;
      end: string;
    }) => t("country.chartAlt", values),
    ofTotal: (values: { total: number }) => t("country.ofTotal", values),
    dataYear: (year: number) => t("country.dataYear", { year }),
    worldLabel: t("country.groups.world"),
    countryLabel: name,
    regionLabel: profile.regionName ?? t("country.groups.region"),
    incomeLabel: profile.incomeName ?? t("country.groups.income"),
  };

  const keyViews = buildKeyViews(profile, name, locale, labels);
  const rows = buildIndicatorRows(profile, locale, labels);
  const themeIds = THEME_IDS.filter((id) => rows.some((row) => row.themeId === id));

  const relative = new Intl.RelativeTimeFormat(locale, { numeric: "always", style: "short" });
  const generatedAt = Date.parse(profile.generatedAt);

  const newsItems = profile.news.map(({ item, neighborName, regionName }) => {
    const indicator = profile.indicators.find(
      (candidate) => candidate.indicatorId === item.indicatorId,
    );
    const days = Math.round((Date.parse(item.createdAt) - generatedAt) / MS_PER_DAY);

    return {
      id: item.id,
      when: relative.format(days, "day"),
      ...describeNews(t, locale, unitLabels, {
        item,
        unit: indicator?.unit,
        decimals: indicator?.decimals,
        neighborName,
        regionName,
      }),
    };
  });

  return (
    <PageShell locale={locale}>
      <section className="pt-6">
        <div className={wrapClass}>
          <CountryOverview
            items={keyViews}
            countryName={name}
            trendLabels={trendLabels}
            header={
              <>
                <nav
                  className="flex h-6 items-center gap-1.5 text-caption text-foreground-3"
                  aria-label={t("country.breadcrumb")}
                >
                  <Link href="/pays" className="hover:text-foreground">
                    {t("country.breadcrumb")}
                  </Link>

                  {profile.regionCode && profile.regionName && (
                    <>
                      <ChevronRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />

                      <Link
                        href={`/regions/${profile.regionCode}`}
                        className="hover:text-foreground"
                      >
                        {profile.regionName}
                      </Link>
                    </>
                  )}

                  <ChevronRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
                  <span className="text-foreground">{name}</span>
                </nav>

                <div className="flex h-24 items-center gap-4">
                  <Flag iso2={profile.country.iso2} className="w-14 rounded-md" />

                  <div className="min-w-0 flex-1">
                    <h1 className="text-display font-bold leading-10 tracking-tight">{name}</h1>
                    <p className="mt-1 flex flex-wrap items-center text-caption text-foreground-3">
                      {profile.regionName}
                      {profile.incomeName && (
                        <>
                          <Separator />
                          {profile.incomeName}
                        </>
                      )}
                      <Separator />
                      <span className="font-mono">{profile.country.code}</span>
                    </p>
                  </div>

                  <WatchButton
                    code={profile.country.code}
                    addLabel={t("country.addToList")}
                    removeLabel={t("country.removeFromList")}
                  />

                  <Button variant="outline" size="icon" aria-label={t("country.share")}>
                    <Share className="size-4" aria-hidden="true" />
                  </Button>

                  <Button asChild variant="outline">
                    <Link href={{ pathname: "/comparer", query: { pays: profile.country.code } }}>
                      {t("country.compare")}
                    </Link>
                  </Button>
                </div>
              </>
            }
            list={
              <CountryIndicators
                rows={rows}
                themeIds={themeIds}
                themeNames={
                  Object.fromEntries(THEME_IDS.map((id) => [id, t(`themes.${id}`)])) as Record<
                    ThemeId,
                    string
                  >
                }
                trendLabels={trendLabels}
              />
            }
            rail={
              <>
                <article className={cardClass}>
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-semibold">{t("country.news.title")}</h2>

                    <Link href="/actualites" className="text-caption font-semibold text-accent">
                      {t("country.news.all")}
                    </Link>
                  </div>

                  {newsItems.length === 0 && (
                    <p className="mt-3 text-caption text-foreground-3">{t("country.news.empty")}</p>
                  )}

                  {newsItems.map((item) => (
                    <div key={item.id} className="mt-2 border-t border-border py-3">
                      <div className="flex items-center gap-1.5 text-xs font-medium text-foreground-3">
                        <span className="inline-flex h-5.5 items-center rounded-sm bg-muted px-2 text-xs font-semibold text-foreground-2">
                          {item.badge}
                        </span>
                        {item.when}
                      </div>

                      <p className="mt-1.5 text-caption">{item.text}</p>
                    </div>
                  ))}
                </article>

                <SimilarCard profile={profile} locale={locale} unitLabels={unitLabels} />

                {profile.neighbors.length > 0 && (
                  <article className={cardClass}>
                    <h2 className="text-base font-semibold">{t("country.neighbors.title")}</h2>

                    <ul className="mt-2.5 flex flex-wrap gap-2">
                      {profile.neighbors.map((neighbor) => (
                        <li key={neighbor.code}>
                          <Link
                            href={`/pays/${neighbor.code}`}
                            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-caption font-medium text-foreground-2 hover:border-border-strong hover:bg-subtle"
                          >
                            <Flag iso2={neighbor.iso2} className="w-4" />
                            {countryName(neighbor.iso2, neighbor.name)}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </article>
                )}
              </>
            }
          />
        </div>
      </section>
    </PageShell>
  );
}

async function SimilarCard({
  profile,
  locale,
  unitLabels,
}: {
  profile: CountryProfile;
  locale: string;
  unitLabels: Record<Unit, string>;
}) {
  const t = await getTranslations({ locale });
  const display = new Intl.DisplayNames([locale], { type: "region" });

  if (profile.similar.length === 0) return null;

  return (
    <article className={cardClass}>
      <h2 className="text-base font-semibold">{t("country.similar.title")}</h2>
      <p className="mt-1 text-xs font-medium text-foreground-3">{t("country.similar.subtitle")}</p>

      <ul className="mt-2">
        {profile.similar.map(({ country, gdpPerCapita }) => (
          <li key={country.code} className="border-t border-border first:border-t-0">
            <Link
              href={`/pays/${country.code}`}
              className="grid grid-cols-mini items-center gap-x-2.5 py-2.75 hover:underline"
            >
              <Flag iso2={country.iso2} />
              <span className="truncate text-caption font-semibold">
                {(country.iso2 ? display.of(country.iso2) : undefined) ?? country.name}
              </span>

              {gdpPerCapita !== undefined && (
                <span className="font-mono text-caption text-foreground-2">
                  {joinValue(formatValue(gdpPerCapita, "usd_ppp", 0, locale, unitLabels))}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </article>
  );
}

import { ChevronRight, Share, Star } from "lucide-react";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import type { CountryProfile } from "@merid/application";
import { THEME_IDS } from "@merid/domain";
import type { ThemeId, Unit } from "@merid/domain";

import { buttonClass, iconButtonClass, wrapClass } from "@/components/button-classes";
import { CountryIndicators } from "@/components/country-indicators";
import { CountryOverview } from "@/components/country-overview";
import { Flag } from "@/components/flag";
import { PageShell } from "@/components/page-shell";
import { Separator } from "@/components/separator";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { loadCountryCodes, loadCountryProfile } from "@/lib/container";
import { buildIndicatorRows, buildKeyViews } from "@/lib/country-view";
import { formatValue, joinValue, toMessageKey } from "@/lib/format";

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
const NEWS_VALUE_KEYS = ["value", "oldValue", "newValue", "threshold"] as const;

const cardClass = "rounded-lg border border-border bg-surface p-5";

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
  const scoreTexts: Record<string, string> = {};
  for (let scored = 1; scored <= rows.length; scored += 1) {
    for (let better = 0; better <= scored; better += 1) {
      scoreTexts[`${better}:${scored}`] = t("country.list.score", { better, scored });
    }
  }
  const newsItems = profile.news.map(({ item, neighborName, regionName }) => {
    const indicator = profile.indicators.find(
      (candidate) => candidate.indicatorId === item.indicatorId,
    );
    const values = Object.fromEntries(
      NEWS_VALUE_KEYS.flatMap((key) => {
        const raw = item.params[key];
        if (typeof raw !== "number" || !indicator) return [];

        return [
          [
            key,
            joinValue(formatValue(raw, indicator.unit, indicator.decimals, locale, unitLabels)),
          ],
        ];
      }),
    );

    return {
      id: item.id,
      badge: t(`news.types.${item.type}`),
      text: t(`news.text.${item.type}`, {
        ...item.params,
        ...values,
        indicator: t(`indicators.${toMessageKey(item.indicatorId)}`),
        year: item.year,
        neighbor: neighborName ?? "",
        region: regionName ?? "",
      }),
    };
  });

  return (
    <PageShell locale={locale}>
      <section className="pt-8">
        <div className={wrapClass}>
          <nav
            className="flex items-center gap-1.5 text-caption text-foreground-3"
            aria-label={t("country.breadcrumb")}
          >
            <Link href="/" className="hover:text-foreground">
              {t("country.breadcrumb")}
            </Link>
            <ChevronRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
            <span className="text-foreground">{name}</span>
          </nav>

          <div className="mt-2 flex min-h-16 flex-wrap items-center gap-4">
            <Flag iso2={profile.country.iso2} className="w-14" />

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

            <button type="button" className={iconButtonClass} aria-label={t("country.addToList")}>
              <Star className="size-4" aria-hidden="true" />
            </button>
            <button type="button" className={iconButtonClass} aria-label={t("country.share")}>
              <Share className="size-4" aria-hidden="true" />
            </button>
            <Link href="/" className={buttonClass}>
              {t("country.compare")}
            </Link>
          </div>

          <div className="mt-2 grid items-start gap-8 lg:grid-cols-hero">
            <div className="min-w-0">
              <CountryOverview
                items={keyViews}
                trendLabels={trendLabels}
                labels={{
                  keyLabel: t("country.keyLabel"),
                  periodLabel: t("country.periodLabel"),
                  periodNames: {
                    5: t("home.periods.5"),
                    10: t("home.periods.10"),
                    20: t("home.periods.20"),
                  },
                  comparison: t("country.comparison"),
                  source: t("country.source"),
                }}
              />

              <h2 className="mt-8 mb-3 text-xl font-semibold leading-7 tracking-tight">
                {t("country.list.title")}
              </h2>

              <CountryIndicators
                rows={rows}
                themeIds={themeIds}
                themeNames={
                  Object.fromEntries(THEME_IDS.map((id) => [id, t(`themes.${id}`)])) as Record<
                    ThemeId,
                    string
                  >
                }
                scoreTexts={scoreTexts}
                trendLabels={trendLabels}
                labels={{
                  sortLabel: t("country.list.sortLabel"),
                  sorts: {
                    theme: t("country.list.sorts.theme"),
                    rank: t("country.list.sorts.rank"),
                  },
                  empty: t("country.list.empty"),
                  staleNote: t("country.list.stale"),
                  columns: {
                    indicator: t("country.list.columns.indicator"),
                    value: t("country.list.columns.value"),
                    rank: t("country.list.columns.rank"),
                    oneYear: t("country.list.columns.oneYear"),
                    fiveYears: t("country.list.columns.fiveYears"),
                    tenYears: t("country.list.columns.tenYears"),
                  },
                }}
              />
            </div>

            <aside className="flex flex-col gap-4 lg:pt-5">
              <article className={cardClass}>
                <h2 className="text-base font-semibold">{t("country.news.title")}</h2>

                {newsItems.length === 0 && (
                  <p className="mt-3 text-caption text-foreground-3">{t("country.news.empty")}</p>
                )}

                <ul className="mt-2">
                  {newsItems.map((item) => (
                    <li key={item.id} className="border-t border-border py-3 first:border-t-0">
                      <span className="rounded-sm bg-muted px-1.5 py-0.5 text-micro font-semibold uppercase tracking-wider text-foreground-2">
                        {item.badge}
                      </span>
                      <p className="mt-1.5 text-caption">{item.text}</p>
                    </li>
                  ))}
                </ul>
              </article>

              <SimilarCard profile={profile} locale={locale} unitLabels={unitLabels} />

              {profile.neighbors.length > 0 && (
                <article className={cardClass}>
                  <h2 className="text-base font-semibold">{t("country.neighbors.title")}</h2>

                  <ul className="mt-3 flex flex-wrap gap-2">
                    {profile.neighbors.map((neighbor) => (
                      <li key={neighbor.code}>
                        <Link
                          href={`/pays/${neighbor.code}`}
                          className="inline-flex h-8 items-center gap-2 rounded-full border border-border bg-surface px-2.5 text-caption font-medium hover:border-border-strong"
                        >
                          <Flag iso2={neighbor.iso2} className="w-4" />
                          {countryName(neighbor.iso2, neighbor.name)}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </article>
              )}
            </aside>
          </div>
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
      <p className="mt-1 text-xs text-foreground-3">{t("country.similar.subtitle")}</p>

      <ul className="mt-2">
        {profile.similar.map(({ country, gdpPerCapita }) => (
          <li key={country.code}>
            <Link
              href={`/pays/${country.code}`}
              className="grid h-10 grid-cols-mini items-center gap-2.5 hover:underline"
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

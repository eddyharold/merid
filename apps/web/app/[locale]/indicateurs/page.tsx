import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { THEME_IDS } from "@merid/domain";

import { wrapClass } from "@/components/button-classes";
import { IndicatorsSection } from "@/components/indicators-section";
import { PageShell } from "@/components/page-shell";
import { routing } from "@/i18n/routing";
import { loadIndicatorsOverview } from "@/lib/container";

export default async function IndicatorsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, overview] = await Promise.all([getTranslations(), loadIndicatorsOverview()]);

  if (!overview) {
    return (
      <PageShell locale={locale}>
        <p className={`${wrapClass} py-24 text-center text-foreground-3`}>{t("home.empty")}</p>
      </PageShell>
    );
  }

  const count = overview.indicators.length;
  const themeCount = THEME_IDS.filter((id) =>
    overview.indicators.some((row) => row.themeId === id),
  ).length;
  const lastRun = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }).format(
    new Date(overview.generatedAt),
  );

  return (
    <PageShell locale={locale}>
      <section className="pt-8">
        <div className={wrapClass}>
          <div className="mb-6 flex min-h-18 flex-wrap items-center justify-between gap-8">
            <div>
              <h1 className="text-display font-bold leading-10 tracking-tight">
                {t("indicatorsPage.title")}
              </h1>
              <p className="mt-1 text-caption text-foreground-3">
                {t("indicatorsPage.subtitle", { count })}
              </p>
            </div>

            <dl className="flex h-14 whitespace-nowrap">
              {[
                [t("indicatorsPage.stats.indicators"), String(count)],
                [t("indicatorsPage.stats.themes"), String(themeCount)],
                [t("indicatorsPage.stats.countries"), String(overview.countryCount)],
                [t("indicatorsPage.stats.lastRun"), lastRun],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex flex-col justify-center gap-0.5 border-s border-border px-5 first:border-s-0 last:pe-0"
                >
                  <dt className="text-xs font-medium text-foreground-3">{label}</dt>
                  <dd className="m-0 font-mono text-xl font-semibold leading-7">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <IndicatorsSection overview={overview} locale={locale} />
        </div>
      </section>
    </PageShell>
  );
}

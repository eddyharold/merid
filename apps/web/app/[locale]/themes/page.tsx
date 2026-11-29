import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { THEME_IDS } from "@merid/domain";

import { wrapClass } from "@/components/button-classes";
import { PageShell } from "@/components/page-shell";
import { ThemeIcon } from "@/components/theme-icon";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { loadIndicatorsOverview } from "@/lib/container";
import { toMessageKey } from "@/lib/format";

export default async function ThemesPage({ params }: { params: Promise<{ locale: string }> }) {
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

  const themes = THEME_IDS.map((id) => ({
    id,
    indicators: overview.indicators.filter((row) => row.themeId === id),
  }));

  return (
    <PageShell locale={locale}>
      <section className="pt-8">
        <div className={wrapClass}>
          <h1 className="text-display font-bold leading-10 tracking-tight">
            {t("themesPage.title")}
          </h1>
          <p className="mt-1 mb-6 text-caption text-foreground-3">{t("themesPage.subtitle")}</p>

          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {themes.map((theme) => (
              <li key={theme.id}>
                <Link
                  href={`/themes/${theme.id}`}
                  className="flex h-full flex-col gap-3 rounded-lg border border-border bg-surface p-5 hover:border-border-strong"
                >
                  <span className="flex items-center gap-3">
                    <span className="flex size-10 flex-none items-center justify-center rounded-lg bg-muted text-foreground-2">
                      <ThemeIcon themeId={theme.id} />
                    </span>

                    <span className="min-w-0">
                      <span className="block text-base font-semibold">
                        {t(`themes.${theme.id}`)}
                      </span>
                      <span className="block text-xs text-foreground-3">
                        {t("themesPage.indicatorCount", { count: theme.indicators.length })}
                      </span>
                    </span>
                  </span>

                  <span className="flex flex-col gap-1 text-caption text-foreground-2">
                    {theme.indicators.slice(0, 4).map((row) => (
                      <span key={row.indicatorId} className="truncate">
                        {t(`indicators.${toMessageKey(row.indicatorId)}`)}
                      </span>
                    ))}

                    {theme.indicators.length === 0 && (
                      <span className="text-foreground-3">{t("themesPage.empty")}</span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </PageShell>
  );
}

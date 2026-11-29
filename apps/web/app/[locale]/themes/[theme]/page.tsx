import { ChevronRight } from "lucide-react";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { THEME_IDS } from "@merid/domain";
import type { ThemeId } from "@merid/domain";

import { wrapClass } from "@/components/button-classes";
import { IndicatorsSection } from "@/components/indicators-section";
import { PageShell } from "@/components/page-shell";
import { ThemeIcon } from "@/components/theme-icon";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { loadIndicatorsOverview } from "@/lib/container";

type Params = { locale: string; theme: string };

function isThemeId(value: string): value is ThemeId {
  return (THEME_IDS as ReadonlyArray<string>).includes(value);
}

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => THEME_IDS.map((theme) => ({ locale, theme })));
}

export default async function ThemePage({ params }: { params: Promise<Params> }) {
  const { locale, theme } = await params;
  if (!hasLocale(routing.locales, locale) || !isThemeId(theme)) notFound();
  setRequestLocale(locale);

  const [t, overview] = await Promise.all([getTranslations(), loadIndicatorsOverview()]);
  const count = overview?.indicators.filter((row) => row.themeId === theme).length ?? 0;

  return (
    <PageShell locale={locale}>
      <section className="pt-8">
        <div className={wrapClass}>
          <nav
            className="flex items-center gap-1.5 text-caption text-foreground-3"
            aria-label={t("themesPage.title")}
          >
            <Link href="/themes" className="hover:text-foreground">
              {t("themesPage.title")}
            </Link>
            <ChevronRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
            <span className="text-foreground">{t(`themes.${theme}`)}</span>
          </nav>

          <div className="mt-2 mb-6 flex items-center gap-4">
            <span className="flex size-14 flex-none items-center justify-center rounded-lg border border-border bg-muted text-foreground-2">
              <ThemeIcon themeId={theme} className="size-6" />
            </span>

            <div>
              <h1 className="text-display font-bold leading-10 tracking-tight">
                {t(`themes.${theme}`)}
              </h1>
              <p className="mt-1 text-caption text-foreground-3">
                {t("themesPage.indicatorCount", { count })}
              </p>
            </div>
          </div>

          {overview ? (
            <IndicatorsSection overview={overview} locale={locale} themeId={theme} />
          ) : (
            <p className="py-24 text-center text-foreground-3">{t("home.empty")}</p>
          )}
        </div>
      </section>
    </PageShell>
  );
}

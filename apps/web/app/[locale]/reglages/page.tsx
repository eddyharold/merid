import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { wrapClass } from "@/components/button-classes";
import { PageShell } from "@/components/page-shell";
import { SettingsForm } from "@/components/settings-form";
import { routing } from "@/i18n/routing";
import { loadCountriesOverview } from "@/lib/container";
import { buildCountryNamer } from "@/lib/labels";

export default async function SettingsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, overview] = await Promise.all([getTranslations(), loadCountriesOverview()]);
  const countryName = buildCountryNamer(locale);
  const countries = (overview?.countries ?? [])
    .map((summary) => ({
      code: summary.country.code,
      name: countryName(summary.country.iso2, summary.country.name),
    }))
    .toSorted((left, right) => left.name.localeCompare(right.name, locale));
  const languageNames = new Intl.DisplayNames([locale], { type: "language" });

  return (
    <PageShell locale={locale}>
      <section className="pt-8">
        <div className={`${wrapClass} max-w-3xl`}>
          <h1 className="text-display font-bold leading-10 tracking-tight">
            {t("settingsPage.title")}
          </h1>
          <p className="mt-1 mb-6 text-caption text-foreground-3">{t("settingsPage.subtitle")}</p>

          <SettingsForm
            locale={locale}
            locales={routing.locales.map((code) => ({
              code,
              name: languageNames.of(code) ?? code,
            }))}
            countries={countries}
            labels={{
              language: t("settingsPage.language"),
              languageHint: t("settingsPage.languageHint"),
              theme: t("settingsPage.theme"),
              themeHint: t("settingsPage.themeHint"),
              themes: {
                system: t("settingsPage.themes.system"),
                light: t("settingsPage.themes.light"),
                dark: t("settingsPage.themes.dark"),
              },
              emojis: t("settingsPage.emojis"),
              emojisHint: t("settingsPage.emojisHint"),
              country: t("settingsPage.country"),
              countryHint: t("settingsPage.countryHint"),
              countryNone: t("settingsPage.countryNone"),
            }}
          />
        </div>
      </section>
    </PageShell>
  );
}

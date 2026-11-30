import { Check } from "lucide-react";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { wrapClass } from "@/components/button-classes";
import { PageShell } from "@/components/page-shell";
import { SettingsForm } from "@/components/settings-form";
import { routing } from "@/i18n/routing";
import { loadCountriesOverview } from "@/lib/container";
import { buildCountryNamer } from "@/lib/labels";

const FREQUENT_COUNT = 12;
const POPULATION_ID = "SP.POP.TOTL";
const SAMPLE_NUMBER = 1234.5;
const SAMPLE_RANK = 152;
const SAMPLE_DATE = new Date(Date.UTC(2026, 10, 24));

export default async function SettingsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, overview] = await Promise.all([getTranslations(), loadCountriesOverview()]);
  const countryName = buildCountryNamer(locale);
  const summaries = overview?.countries ?? [];
  const countries = summaries
    .map((summary) => ({
      code: summary.country.code,
      iso2: summary.country.iso2,
      name: countryName(summary.country.iso2, summary.country.name),
      regionName: summary.regionName ?? "",
    }))
    .toSorted((left, right) => left.name.localeCompare(right.name, locale));
  const frequent = summaries
    .toSorted(
      (left, right) => (right.values[POPULATION_ID] ?? 0) - (left.values[POPULATION_ID] ?? 0),
    )
    .slice(0, FREQUENT_COUNT)
    .map((summary) => summary.country.code);
  const formats = [
    new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(SAMPLE_DATE),
    new Intl.NumberFormat(locale).format(SAMPLE_NUMBER),
    t("settingsPage.language.sampleRank", { rank: SAMPLE_RANK, total: 185 }),
    new Intl.NumberFormat(locale, {
      style: "percent",
      signDisplay: "always",
      minimumFractionDigits: 1,
    }).format(0.026),
  ];
  const languageNames = new Intl.DisplayNames(routing.locales, { type: "language" });
  const themeChoices = (["light", "dark", "system"] as const).map((choice) => [
    choice,
    { name: t(`settingsPage.theme.${choice}`), hint: t(`settingsPage.theme.${choice}Hint`) },
  ]);
  const emojiRows = t.raw("settingsPage.emojis.rows") as {
    what: string;
    on: string;
    always: boolean;
  }[];

  return (
    <PageShell locale={locale}>
      <section className="pt-8">
        <div className={wrapClass}>
          <div className="mb-8 flex items-start justify-between gap-4">
            <div>
              <h1 className="text-display font-bold leading-10 tracking-tight">
                {t("settingsPage.title")}
              </h1>

              <p className="mt-1 text-caption text-foreground-3">{t("settingsPage.subtitle")}</p>
            </div>

            <span className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full bg-fav/10 px-3 text-caption font-semibold text-fav">
              <Check className="size-4" aria-hidden="true" />

              {t("settingsPage.saved")}
            </span>
          </div>

          <SettingsForm
            locale={locale}
            locales={routing.locales.map((code) => ({
              code,
              name: languageNames.of(code) ?? code,
              hint: t(`settingsPage.language.${code}Hint`),
            }))}
            countries={countries}
            frequent={frequent}
            formats={formats}
            labels={{
              saved: t("settingsPage.saved"),
              sections: t.raw("settingsPage.sections") as string[],
              sectionsLabel: t("settingsPage.sectionsLabel"),
              method: t("settingsPage.method"),
              noteTitle: t("settingsPage.noteTitle"),
              noteText: t("settingsPage.noteText"),
              language: {
                title: t("settingsPage.language.title"),
                hint: t("settingsPage.language.hint"),
                preview: t("settingsPage.language.preview"),
              },
              theme: {
                title: t("settingsPage.theme.title"),
                hint: t("settingsPage.theme.hint"),
                choices: Object.fromEntries(themeChoices) as Record<
                  "light" | "dark" | "system",
                  { name: string; hint: string }
                >,
              },
              emojis: {
                title: t("settingsPage.emojis.title"),
                hint: t("settingsPage.emojis.hint"),
                toggle: t("settingsPage.emojis.toggle"),
                toggleHint: t("settingsPage.emojis.toggleHint"),
                on: t("settingsPage.emojis.on"),
                off: t("settingsPage.emojis.off"),
                previewTitle: t("settingsPage.emojis.previewTitle"),
                sober: t("settingsPage.emojis.sober"),
                withEmojis: t("settingsPage.emojis.withEmojis"),
                noteOn: t("settingsPage.emojis.noteOn"),
                noteOff: t("settingsPage.emojis.noteOff"),
                shareText: t.raw("settingsPage.emojis.shareText") as string,
                source: t("settingsPage.emojis.source"),
                tableTitle: t("settingsPage.emojis.tableTitle"),
                columns: {
                  content: t("settingsPage.emojis.columns.content"),
                  byDefault: t("settingsPage.emojis.columns.byDefault"),
                  withOption: t("settingsPage.emojis.columns.withOption"),
                },
                without: t("settingsPage.emojis.without"),
                rows: emojiRows,
              },
              country: {
                title: t("settingsPage.country.title"),
                hint: t("settingsPage.country.hint"),
                current: t("settingsPage.country.current"),
                none: t("settingsPage.country.none"),
                noneHint: t("settingsPage.country.noneHint"),
                badge: t("settingsPage.country.badge"),
                search: t.raw("settingsPage.country.search") as string,
                frequent: t("settingsPage.country.frequent"),
                empty: t("settingsPage.country.empty"),
                clear: t("settingsPage.country.clear"),
              },
              device: {
                title: t("settingsPage.device.title"),
                hint: t("settingsPage.device.hint"),
                rows: {
                  language: t("settingsPage.language.title"),
                  theme: t("settingsPage.theme.title"),
                  emojis: t("settingsPage.emojis.title"),
                  country: t("settingsPage.country.title"),
                  list: t("settingsPage.device.list"),
                },
                emojiValues: {
                  on: t("settingsPage.device.emojisOn"),
                  off: t("settingsPage.device.emojisOff"),
                },
                themeValues: {
                  light: t("settingsPage.theme.light"),
                  dark: t("settingsPage.theme.dark"),
                  system: t("settingsPage.theme.system"),
                },
                listOne: t.raw("settingsPage.device.listOne") as string,
                listOther: t.raw("settingsPage.device.listOther") as string,
                listEmpty: t("settingsPage.device.listEmpty"),
                reset: t("settingsPage.device.reset"),
                clearList: t("settingsPage.device.clearList"),
                confirmNote: t("settingsPage.device.confirmNote"),
                confirmTitle: t("settingsPage.device.confirmTitle"),
                confirmText: t("settingsPage.device.confirmText"),
                cancel: t("settingsPage.device.cancel"),
                eraseAll: t("settingsPage.device.eraseAll"),
              },
            }}
          />
        </div>
      </section>
    </PageShell>
  );
}

import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import type { CountryProfile, ProfileIndicator } from "@merid/application";
import { THEME_IDS } from "@merid/domain";

import { wrapClass } from "@/components/button-classes";
import { ComparePicker } from "@/components/compare-picker";
import { Flag } from "@/components/flag";
import { PageShell } from "@/components/page-shell";
import { Rank } from "@/components/rank";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { loadCountriesOverview, loadCountryProfile } from "@/lib/container";
import { formatValue, joinValue, toMessageKey } from "@/lib/format";
import { buildCountryNamer, buildUnitLabels } from "@/lib/labels";

const MAX_COUNTRIES = 4;

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ pays?: string }>;
};

function parseCodes(raw: string | undefined): string[] {
  const codes = (raw ?? "")
    .split(",")
    .map((code) => code.trim().toUpperCase())
    .filter((code) => /^[A-Z]{3}$/.test(code));

  return [...new Set(codes)].slice(0, MAX_COUNTRIES);
}

function bestCode(
  indicatorId: string,
  profiles: ReadonlyArray<CountryProfile>,
): string | undefined {
  const entries = profiles.flatMap((profile) => {
    const entry = profile.indicators.find((item) => item.indicatorId === indicatorId);

    return entry && !entry.isStale ? [{ code: profile.country.code, entry }] : [];
  });
  const direction = entries[0]?.entry.direction;
  if (entries.length < 2 || !direction || direction === "neutral") return undefined;

  const sorted = entries.toSorted((left, right) =>
    direction === "higher_better"
      ? right.entry.value - left.entry.value
      : left.entry.value - right.entry.value,
  );

  return sorted[0]?.code;
}

export default async function ComparePage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const { pays } = await searchParams;
  const codes = parseCodes(pays);
  const [t, overview] = await Promise.all([getTranslations(), loadCountriesOverview()]);

  if (!overview) {
    return (
      <PageShell locale={locale}>
        <p className={`${wrapClass} py-24 text-center text-foreground-3`}>{t("home.empty")}</p>
      </PageShell>
    );
  }

  const countryName = buildCountryNamer(locale);
  const unitLabels = buildUnitLabels(t);
  const options = overview.countries
    .map((summary) => ({
      code: summary.country.code,
      iso2: summary.country.iso2,
      name: countryName(summary.country.iso2, summary.country.name),
    }))
    .toSorted((left, right) => left.name.localeCompare(right.name, locale));
  const profiles = (await Promise.all(codes.map((code) => loadCountryProfile(code)))).filter(
    (profile) => profile !== undefined,
  );
  const selected = profiles.map((profile) => ({
    code: profile.country.code,
    iso2: profile.country.iso2,
    name: countryName(profile.country.iso2, profile.country.name),
  }));
  const indicators = overview.indicators;
  const format = (entry: ProfileIndicator) =>
    joinValue(formatValue(entry.value, entry.unit, entry.decimals, locale, unitLabels));

  return (
    <PageShell locale={locale}>
      <section className="pt-8">
        <div className={wrapClass}>
          <h1 className="text-display font-bold leading-10 tracking-tight">
            {t("comparePage.title")}
          </h1>
          <p className="mt-1 mb-6 text-caption text-foreground-3">{t("comparePage.subtitle")}</p>

          <ComparePicker
            selected={selected}
            options={options}
            max={MAX_COUNTRIES}
            labels={{
              add: t("comparePage.add"),
              remove: t("comparePage.remove"),
              full: t("comparePage.full", { count: MAX_COUNTRIES }),
            }}
          />

          {profiles.length < 2 ? (
            <p className="mt-8 rounded-lg border border-border bg-surface p-6 text-foreground-3">
              {t("comparePage.hint")}
            </p>
          ) : (
            <div className="mt-6 overflow-x-auto rounded-lg border border-border bg-surface">
              <table className="w-full min-w-160 text-start">
                <thead>
                  <tr className="h-12 bg-subtle text-sm font-semibold text-foreground-3">
                    <th className="px-4 text-start font-semibold">{t("comparePage.indicator")}</th>

                    {profiles.map((profile) => (
                      <th key={profile.country.code} className="px-4 text-end font-semibold">
                        <Link
                          href={`/pays/${profile.country.code}`}
                          className="inline-flex items-center gap-2 text-foreground hover:underline"
                        >
                          <Flag iso2={profile.country.iso2} className="w-5" />
                          {countryName(profile.country.iso2, profile.country.name)}
                        </Link>
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {THEME_IDS.flatMap((themeId) => {
                    const members = indicators.filter((indicator) => indicator.themeId === themeId);
                    if (members.length === 0) return [];

                    return [
                      <tr
                        key={themeId}
                        className="h-10 border-t border-border bg-subtle text-base font-semibold"
                      >
                        <th colSpan={profiles.length + 1} className="px-4 text-start">
                          {t(`themes.${themeId}`)}
                        </th>
                      </tr>,
                      ...members.map((indicator) => {
                        const best = bestCode(indicator.id, profiles);

                        return (
                          <tr key={indicator.id} className="h-14 border-t border-border">
                            <td className="px-4">
                              <Link
                                href={`/classements/${indicator.id}`}
                                className="font-medium hover:underline"
                              >
                                {t(`indicators.${toMessageKey(indicator.id)}`)}
                              </Link>
                            </td>

                            {profiles.map((profile) => {
                              const entry = profile.indicators.find(
                                (item) => item.indicatorId === indicator.id,
                              );

                              return (
                                <td key={profile.country.code} className="px-4 text-end">
                                  {entry ? (
                                    <>
                                      <span
                                        className={`font-mono tabular-nums ${best === profile.country.code ? "font-bold text-fav" : "font-semibold"}`}
                                      >
                                        {format(entry)}
                                      </span>

                                      {entry.rank !== undefined && (
                                        <Rank
                                          value={entry.rank}
                                          className="block text-xs text-foreground-3"
                                        />
                                      )}
                                    </>
                                  ) : (
                                    <span className="text-foreground-3">{t("comparePage.na")}</span>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      }),
                    ];
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </PageShell>
  );
}

import type { Unit } from "@merid/domain";

import type { Translator } from "@/lib/translator";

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

export function buildUnitLabels(t: Translator): Record<Unit, string> {
  return Object.fromEntries(UNITS.map((unit) => [unit, t(`units.${unit}`)])) as Record<
    Unit,
    string
  >;
}

export function buildTrendLabels(t: Translator) {
  return {
    fav: t("trend.favorable"),
    unfav: t("trend.unfavorable"),
    flat: t("trend.neutral"),
  };
}

export function buildCountryNamer(locale: string) {
  const display = new Intl.DisplayNames([locale], { type: "region" });

  return (iso2: string | undefined, fallback: string): string => {
    try {
      return iso2 ? (display.of(iso2) ?? fallback) : fallback;
    } catch {
      return fallback;
    }
  };
}

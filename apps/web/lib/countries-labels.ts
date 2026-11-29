import type { Translator } from "@/lib/translator";

export function buildGridLabels(t: Translator, indicatorCount: number) {
  return {
    empty: t("countries.empty"),
    notAvailable: t("countries.notAvailable"),
    watchAdd: t("countries.watchAdd"),
    watchRemove: t("countries.watchRemove"),
    coverageTexts: Object.fromEntries(
      Array.from({ length: indicatorCount + 1 }, (_, count) => [
        String(count),
        t("countries.coverage", { count }),
      ]),
    ),
    columns: {
      rank: t("countries.columns.rank"),
      country: t("countries.columns.country"),
      coverage: t("countries.columns.coverage"),
      list: t("countries.columns.list"),
    },
  };
}

export function buildCountsByNumber(
  t: Translator,
  key: "countries.countryCount" | "countries.viewAll" | "region.viewCountries",
  max: number,
): Record<string, string> {
  return Object.fromEntries(
    Array.from({ length: max + 1 }, (_, count) => [String(count), t(key, { count })]),
  );
}

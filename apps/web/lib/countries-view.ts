import type { CountrySummary } from "@merid/application";

export type CountryRowView = {
  key: string;
  iso2: string | undefined;
  name: string;
  regionCode: string;
  regionName: string;
  incomeName: string;
  globalRank: number | undefined;
  regionRank: number | undefined;
  coverage: number;
};

export function buildCountryRows(
  countries: ReadonlyArray<CountrySummary>,
  countryName: (iso2: string | undefined, fallback: string) => string,
): CountryRowView[] {
  return countries.map((summary) => ({
    key: summary.country.code,
    iso2: summary.country.iso2,
    name: countryName(summary.country.iso2, summary.country.name),
    regionCode: summary.regionCode ?? "",
    regionName: summary.regionName ?? "",
    incomeName: summary.incomeName ?? "",
    globalRank: summary.globalRank,
    regionRank: summary.regionRank,
    coverage: summary.coverage,
  }));
}

export function sortByRank(
  rows: ReadonlyArray<CountryRowView>,
  scope: "world" | "region",
  locale: string,
): CountryRowView[] {
  const rankOf = (row: CountryRowView) =>
    (scope === "world" ? row.globalRank : row.regionRank) ?? Number.POSITIVE_INFINITY;

  return rows.toSorted(
    (left, right) => rankOf(left) - rankOf(right) || left.name.localeCompare(right.name, locale),
  );
}

const INCOME_ORDER = [/^low\b/i, /^lower/i, /^upper/i, /^high/i];

export function incomeOrder(name: string): number {
  const index = INCOME_ORDER.findIndex((pattern) => pattern.test(name));

  return index === -1 ? INCOME_ORDER.length : index;
}

export function sortIncomeNames(names: ReadonlyArray<string>, locale: string): string[] {
  return [...new Set(names.filter(Boolean))].toSorted(
    (left, right) => incomeOrder(left) - incomeOrder(right) || left.localeCompare(right, locale),
  );
}

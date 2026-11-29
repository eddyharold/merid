import type { AreaCode } from "@merid/domain";

import type { SnapshotArea, SnapshotIndicator } from "../snapshot/types";
import type { CountryRecord } from "./country-records";

const MIN_COVERAGE_NUMERATOR = 12;
const MIN_COVERAGE_DENOMINATOR = 17;
const PERCENT = 100;

export type CountrySummary = {
  country: { code: AreaCode; iso2: string | undefined; name: string };
  regionCode: AreaCode | undefined;
  regionName: string | undefined;
  incomeName: string | undefined;
  coverage: number;
  globalRank: number | undefined;
  regionRank: number | undefined;
  values: Readonly<Record<string, number>>;
};

type Scored = { summary: CountrySummary; score: number | undefined };

export function summarizeCountries(
  records: ReadonlyArray<CountryRecord>,
  areas: ReadonlyArray<SnapshotArea>,
  indicators: ReadonlyArray<SnapshotIndicator>,
): CountrySummary[] {
  const namesByCode = new Map(areas.map((area) => [area.code, area.name]));
  const oriented = indicators.filter((indicator) => indicator.direction !== "neutral");
  const minimum = Math.ceil((oriented.length * MIN_COVERAGE_NUMERATOR) / MIN_COVERAGE_DENOMINATOR);

  const scored = records.map((record): Scored => {
    const percentiles = oriented.flatMap((indicator) => {
      const entry = record.entries[indicator.id];
      if (!entry || entry.isStale || entry.rank === undefined || !entry.rankTotal) return [];
      if (entry.rankTotal < 2) return [];

      return [((entry.rankTotal - entry.rank) / (entry.rankTotal - 1)) * PERCENT];
    });
    const values = Object.fromEntries(
      indicators.flatMap((indicator) => {
        const entry = record.entries[indicator.id];

        return entry && !entry.isStale ? [[indicator.id, entry.value] as const] : [];
      }),
    );

    return {
      score:
        percentiles.length >= minimum && percentiles.length > 0
          ? percentiles.reduce((sum, value) => sum + value, 0) / percentiles.length
          : undefined,
      summary: {
        country: record.country,
        regionCode: record.regionCode,
        regionName: record.regionName,
        incomeName: record.incomeCode ? namesByCode.get(record.incomeCode) : undefined,
        coverage: percentiles.length,
        globalRank: undefined,
        regionRank: undefined,
        values,
      },
    };
  });

  const worldRanks = rankByScore(scored);
  const regionRanks = new Map<string, number>();
  const regionCodes = new Set(scored.map((item) => item.summary.regionCode));
  for (const regionCode of regionCodes) {
    const members = scored.filter((item) => item.summary.regionCode === regionCode);
    for (const [code, rank] of rankByScore(members)) regionRanks.set(code, rank);
  }

  return scored.map(({ summary }) => ({
    ...summary,
    globalRank: worldRanks.get(summary.country.code),
    regionRank: regionRanks.get(summary.country.code),
  }));
}

function rankByScore(items: ReadonlyArray<Scored>): Map<AreaCode, number> {
  const ranked = items
    .flatMap((item) =>
      item.score === undefined ? [] : [{ code: item.summary.country.code, score: item.score }],
    )
    .toSorted((left, right) => right.score - left.score);
  const ranks = new Map<AreaCode, number>();

  let rank = 0;
  ranked.forEach((item, index) => {
    if (item.score !== ranked[index - 1]?.score) rank = index + 1;
    ranks.set(item.code, rank);
  });

  return ranks;
}

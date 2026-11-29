import type { AreaCode, IndicatorId } from "@merid/domain";
import { describe, expect, it } from "vitest";

import type { SnapshotReader } from "../ports";
import type {
  CountryFile,
  CountryIndicatorEntry,
  MetaFile,
  SnapshotArea,
  SnapshotNewsItem,
} from "../snapshot/types";
import { GetIndicatorRanking } from "./get-indicator-ranking";

const INDICATOR_ID = "EG.ELC.ACCS.ZS" as IndicatorId;

function entry(overrides: Partial<CountryIndicatorEntry>): CountryIndicatorEntry {
  return {
    year: 2023,
    value: 50,
    isStale: false,
    rank: 1,
    groups: { world: 60 },
    isRecord: false,
    series: Array.from({ length: 11 }, (_, index) => [2013 + index, 40 + index] as const),
    ...overrides,
  };
}

function makeReader(
  countries: Record<string, CountryIndicatorEntry | undefined>,
  news: ReadonlyArray<SnapshotNewsItem> = [],
): SnapshotReader {
  const meta: MetaFile = {
    schemaVersion: 1,
    runId: "r1" as MetaFile["runId"],
    generatedAt: "2026-11-29T00:00:00.000Z",
    indicators: [
      {
        id: INDICATOR_ID,
        themeId: "energy",
        direction: "higher_better",
        unit: "percent",
        decimals: 1,
        thresholds: [],
        databaseId: "WB_WDI",
      },
    ],
    sources: [{ id: "WB_WDI", name: "WDI", license: "CC BY 4.0", url: "https://example.org" }],
  };
  const areas: SnapshotArea[] = [
    { code: "AFR" as AreaCode, name: "Africa", type: "region" },
    ...Object.keys(countries).map((code) => ({
      code: code as AreaCode,
      iso2: code.slice(0, 2),
      name: code,
      type: "country" as const,
      regionCode: "AFR" as AreaCode,
    })),
  ];

  return {
    meta: () => Promise.resolve(meta),
    areas: () => Promise.resolve(areas),
    country: (code): Promise<CountryFile | undefined> => {
      const value = countries[code];

      return Promise.resolve(
        value ? { areaCode: code, indicators: { [INDICATOR_ID]: value } } : undefined,
      );
    },
    indicator: () => Promise.resolve(undefined),
    news: () => Promise.resolve(news),
  };
}

describe("GetIndicatorRanking", () => {
  it("lists ranked countries by rank, counts the ties at the top and groups regions", async () => {
    const reader = makeReader({
      AAA: entry({ value: 100, rank: 1 }),
      BBB: entry({ value: 100, rank: 1 }),
      CCC: entry({ value: 40, rank: 3, isRecord: true }),
      DDD: undefined,
    });

    const ranking = await new GetIndicatorRanking(reader).execute(INDICATOR_ID);

    expect(ranking?.rows.map((row) => row.country.code)).toEqual(["AAA", "BBB", "CCC"]);
    expect(ranking?.topValue).toBe(100);
    expect(ranking?.topCount).toBe(2);
    expect(ranking?.worldValue).toBe(60);
    expect(ranking?.regions).toEqual([{ code: "AFR", name: "Africa", count: 3 }]);
    expect(ranking?.records.map((row) => row.country.code)).toEqual(["CCC"]);
    expect(ranking?.medianChange5y).toEqual({ value: 5, kind: "points" });
  });

  it("builds a distribution that holds every ranked value", async () => {
    const reader = makeReader({
      AAA: entry({ value: 0, rank: 3 }),
      BBB: entry({ value: 50, rank: 2 }),
      CCC: entry({ value: 100, rank: 1 }),
    });

    const ranking = await new GetIndicatorRanking(reader).execute(INDICATOR_ID);

    expect(ranking?.distribution?.counts).toHaveLength(20);
    expect(ranking?.distribution?.counts.reduce((sum, count) => sum + count, 0)).toBe(3);
    expect(ranking?.distribution?.counts.at(-1)).toBe(1);
  });

  it("flags the countries that got new data in the last run", async () => {
    const news: SnapshotNewsItem[] = [
      {
        id: "new_data-AAA-EG.ELC.ACCS.ZS-2023",
        type: "new_data",
        areaCode: "AAA" as AreaCode,
        indicatorId: INDICATOR_ID,
        year: 2023,
        score: 1,
        params: {},
        createdAt: "2026-11-29T00:00:00.000Z",
      },
    ];
    const reader = makeReader({ AAA: entry({ rank: 1 }), BBB: entry({ rank: 2 }) }, news);

    const ranking = await new GetIndicatorRanking(reader).execute(INDICATOR_ID);

    expect(ranking?.rows.map((row) => row.isNewData)).toEqual([true, false]);
  });

  it("returns undefined for an unknown indicator", async () => {
    const ranking = await new GetIndicatorRanking(makeReader({})).execute("XX.YY" as IndicatorId);

    expect(ranking).toBeUndefined();
  });
});

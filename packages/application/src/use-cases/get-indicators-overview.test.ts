import type { AreaCode, IndicatorId } from "@merid/domain";
import { describe, expect, it } from "vitest";

import type { SnapshotReader } from "../ports";
import type { CountryFile, CountryIndicatorEntry, MetaFile } from "../snapshot/types";
import { GetIndicatorsOverview } from "./get-indicators-overview";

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

function makeReader(files: Record<string, CountryFile>): SnapshotReader {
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
    sources: [],
  };

  return {
    meta: () => Promise.resolve(meta),
    areas: () =>
      Promise.resolve(
        Object.keys(files).map((code) => ({
          code: code as AreaCode,
          iso2: code.slice(0, 2),
          name: code,
          type: "country" as const,
        })),
      ),
    country: (code) => Promise.resolve(files[code]),
    indicator: () => Promise.resolve(undefined),
    news: () => Promise.resolve([]),
  };
}

describe("GetIndicatorsOverview", () => {
  it("reports the leader with its ties, the coverage and the 10-year change of the median", async () => {
    const files = {
      AAA: { areaCode: "AAA" as AreaCode, indicators: { [INDICATOR_ID]: entry({ value: 100 }) } },
      BBB: { areaCode: "BBB" as AreaCode, indicators: { [INDICATOR_ID]: entry({ value: 100 }) } },
      CCC: {
        areaCode: "CCC" as AreaCode,
        indicators: { [INDICATOR_ID]: entry({ value: 40, rank: 3 }) },
      },
    };

    const overview = await new GetIndicatorsOverview(makeReader(files)).execute();
    const [row] = overview.indicators;

    expect(overview.countryCount).toBe(3);
    expect(row?.coveredCount).toBe(3);
    expect(row?.leader?.value).toBe(100);
    expect(row?.leader?.tiedCount).toBe(1);
    expect(row?.worldValue).toBe(60);
    expect(row?.change10y).toEqual({ value: 10, kind: "points" });
  });

  it("returns an empty row when no country has a ranked value", async () => {
    const overview = await new GetIndicatorsOverview(makeReader({})).execute();

    expect(overview.indicators[0]?.leader).toBeUndefined();
    expect(overview.indicators[0]?.coveredCount).toBe(0);
  });
});

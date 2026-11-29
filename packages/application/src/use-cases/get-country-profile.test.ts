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
import { GetCountryProfile } from "./get-country-profile";

const INDICATOR_ID = "EG.ELC.ACCS.ZS" as IndicatorId;
const GDP_ID = "NY.GDP.PCAP.PP.CD";

function entry(overrides: Partial<CountryIndicatorEntry> = {}): CountryIndicatorEntry {
  return {
    year: 2023,
    value: 50,
    isStale: false,
    rank: 2,
    rankTotal: 3,
    groups: { world: 60 },
    isRecord: false,
    series: [[2023, 50]],
    ...overrides,
  };
}

function news(overrides: Partial<SnapshotNewsItem>): SnapshotNewsItem {
  return {
    id: "n",
    type: "rank_change",
    areaCode: "AAA" as AreaCode,
    indicatorId: INDICATOR_ID,
    year: 2023,
    score: 1,
    params: {},
    createdAt: "2026-11-29T00:00:00.000Z",
    ...overrides,
  };
}

function makeReader(newsItems: ReadonlyArray<SnapshotNewsItem> = []): SnapshotReader {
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
  const areas: SnapshotArea[] = [
    { code: "AFR" as AreaCode, name: "Africa", type: "region" },
    {
      code: "AAA" as AreaCode,
      iso2: "AA",
      name: "Aland",
      type: "country",
      regionCode: "AFR" as AreaCode,
      neighbors: ["BBB" as AreaCode],
      similar: ["CCC" as AreaCode],
    },
    { code: "BBB" as AreaCode, iso2: "BB", name: "Bland", type: "country" },
    { code: "CCC" as AreaCode, iso2: "CC", name: "Cland", type: "country" },
  ];
  const files: Record<string, CountryFile> = {
    AAA: { areaCode: "AAA" as AreaCode, indicators: { [INDICATOR_ID]: entry() } },
    CCC: { areaCode: "CCC" as AreaCode, indicators: { [GDP_ID]: entry({ value: 9000 }) } },
  };

  return {
    meta: () => Promise.resolve(meta),
    areas: () => Promise.resolve(areas),
    country: (code) => Promise.resolve(files[code]),
    indicator: () => Promise.resolve(undefined),
    news: () => Promise.resolve(newsItems),
  };
}

describe("GetCountryProfile", () => {
  it("returns the indicators, the region, the neighbors and the similar countries", async () => {
    const profile = await new GetCountryProfile(makeReader()).execute("AAA" as AreaCode);

    expect(profile?.regionName).toBe("Africa");
    expect(profile?.indicators.map((item) => item.indicatorId)).toEqual([INDICATOR_ID]);
    expect(profile?.neighbors.map((item) => item.name)).toEqual(["Bland"]);
    expect(profile?.similar).toEqual([
      { country: { code: "CCC", iso2: "CC", name: "Cland" }, gdpPerCapita: 9000 },
    ]);
  });

  it("keeps the news of the country by score and resolves the neighbor name", async () => {
    const reader = makeReader([
      news({ id: "low", score: 1 }),
      news({ id: "high", score: 9, type: "neighbor_overtake", params: { neighborCode: "BBB" } }),
      news({ id: "other", score: 99, areaCode: "CCC" as AreaCode }),
    ]);

    const profile = await new GetCountryProfile(reader).execute("AAA" as AreaCode);

    expect(profile?.news.map((item) => item.item.id)).toEqual(["high", "low"]);
    expect(profile?.news[0]?.neighborName).toBe("Bland");
  });

  it("returns undefined for an unknown country or a region", async () => {
    const useCase = new GetCountryProfile(makeReader());

    expect(await useCase.execute("ZZZ" as AreaCode)).toBeUndefined();
    expect(await useCase.execute("AFR" as AreaCode)).toBeUndefined();
  });
});

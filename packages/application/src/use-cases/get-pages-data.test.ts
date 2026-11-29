import type { AreaCode, IndicatorId } from "@merid/domain";
import { describe, expect, it } from "vitest";

import type { SnapshotReader } from "../ports";
import type {
  CountryFile,
  CountryIndicatorEntry,
  IndicatorFile,
  MetaFile,
  SnapshotArea,
  SnapshotNewsItem,
} from "../snapshot/types";
import { GetCountriesOverview } from "./get-countries-overview";
import { GetNewsFeed } from "./get-news-feed";
import { GetQuizQuestions } from "./get-quiz-questions";
import { GetRegionProfile } from "./get-region-profile";

const FIRST = "EG.ELC.ACCS.ZS" as IndicatorId;
const SECOND = "SL.UEM.TOTL.ZS" as IndicatorId;

function entry(overrides: Partial<CountryIndicatorEntry>): CountryIndicatorEntry {
  return {
    year: 2023,
    value: 50,
    isStale: false,
    rank: 1,
    rankTotal: 3,
    groups: { world: 60, region: 70 },
    isRecord: false,
    series: [],
    ...overrides,
  };
}

const AREAS: SnapshotArea[] = [
  { code: "AFR" as AreaCode, name: "Africa", type: "region" },
  { code: "EUR" as AreaCode, name: "Europe", type: "region" },
  {
    code: "AAA" as AreaCode,
    iso2: "AA",
    name: "Aland",
    type: "country",
    regionCode: "AFR" as AreaCode,
  },
  {
    code: "BBB" as AreaCode,
    iso2: "BB",
    name: "Bland",
    type: "country",
    regionCode: "AFR" as AreaCode,
  },
  {
    code: "CCC" as AreaCode,
    iso2: "CC",
    name: "Cland",
    type: "country",
    regionCode: "EUR" as AreaCode,
  },
];

function indicator(id: IndicatorId, direction: "higher_better" | "lower_better") {
  return {
    id,
    themeId: "energy" as const,
    direction,
    unit: "percent" as const,
    decimals: 1,
    thresholds: [],
    databaseId: "WB_WDI",
  };
}

function makeReader(news: ReadonlyArray<SnapshotNewsItem> = []): SnapshotReader {
  const meta: MetaFile = {
    schemaVersion: 1,
    runId: "run-1" as MetaFile["runId"],
    generatedAt: "2026-11-29T00:00:00.000Z",
    indicators: [indicator(FIRST, "higher_better"), indicator(SECOND, "lower_better")],
    sources: [],
  };
  const countries: Record<string, CountryFile> = {
    AAA: {
      areaCode: "AAA" as AreaCode,
      indicators: {
        [FIRST]: entry({ value: 90, rank: 1 }),
        [SECOND]: entry({ value: 5, rank: 1 }),
      },
    },
    BBB: {
      areaCode: "BBB" as AreaCode,
      indicators: {
        [FIRST]: entry({ value: 40, rank: 3 }),
        [SECOND]: entry({ value: 9, rank: 2 }),
      },
    },
    CCC: {
      areaCode: "CCC" as AreaCode,
      indicators: { [FIRST]: entry({ value: 70, rank: 2, groups: { world: 60, region: 55 } }) },
    },
  };
  const rankings: Record<string, IndicatorFile> = {
    [FIRST]: {
      indicatorId: FIRST,
      entries: [
        { areaCode: "AAA" as AreaCode, year: 2023, value: 90, isStale: false, rank: 1 },
        { areaCode: "BBB" as AreaCode, year: 2023, value: 40, isStale: false, rank: 3 },
        { areaCode: "CCC" as AreaCode, year: 2023, value: 70, isStale: false, rank: 2 },
      ],
    },
  };

  return {
    meta: () => Promise.resolve(meta),
    areas: () => Promise.resolve(AREAS),
    country: (code) => Promise.resolve(countries[code]),
    indicator: (id) => Promise.resolve(rankings[id]),
    news: () => Promise.resolve(news),
  };
}

describe("GetCountriesOverview", () => {
  it("ranks the countries by average percentile and keeps ties together", async () => {
    const overview = await new GetCountriesOverview(makeReader()).execute();
    const rankOf = (code: string) =>
      overview.countries.find((country) => country.country.code === code);

    expect(rankOf("AAA")?.globalRank).toBe(1);
    expect(rankOf("BBB")?.globalRank).toBeGreaterThan(1);
    expect(overview.regions.map((region) => [region.name, region.countryCount])).toEqual([
      ["Africa", 2],
      ["Europe", 1],
    ]);
  });

  it("gives no global rank to a country with too few indicators", async () => {
    const overview = await new GetCountriesOverview(makeReader()).execute();
    const cland = overview.countries.find((country) => country.country.code === "CCC");

    expect(cland?.coverage).toBe(1);
    expect(cland?.globalRank).toBeUndefined();
  });
});

describe("GetRegionProfile", () => {
  it("compares the regional value with the world and lists the member countries", async () => {
    const profile = await new GetRegionProfile(makeReader()).execute("AFR" as AreaCode);

    expect(profile?.countries.map((country) => country.country.code)).toEqual(["AAA", "BBB"]);
    expect(profile?.indicators[0]).toMatchObject({
      regionValue: 70,
      worldValue: 60,
      isBetter: true,
    });
  });

  it("returns undefined for a country code", async () => {
    expect(await new GetRegionProfile(makeReader()).execute("AAA" as AreaCode)).toBeUndefined();
  });
});

describe("GetNewsFeed", () => {
  it("orders the news by date then score and resolves country names", async () => {
    const base = {
      type: "record" as const,
      indicatorId: FIRST,
      year: 2023,
      params: {},
    };
    const feed = await new GetNewsFeed(
      makeReader([
        { ...base, id: "old", score: 9, createdAt: "2026-11-22T00:00:00.000Z" },
        {
          ...base,
          id: "new",
          score: 1,
          areaCode: "AAA" as AreaCode,
          createdAt: "2026-11-29T00:00:00.000Z",
        },
      ]),
    ).execute();

    expect(feed.items.map((item) => item.item.id)).toEqual(["new", "old"]);
    expect(feed.items[0]?.country?.name).toBe("Aland");
    expect(feed.items[0]?.unit).toBe("percent");
  });
});

describe("GetQuizQuestions", () => {
  it("builds the same distinct questions on every call", async () => {
    const first = await new GetQuizQuestions(makeReader()).execute();
    const second = await new GetQuizQuestions(makeReader()).execute();

    expect(first.length).toBeGreaterThan(0);
    expect(second).toEqual(first);
    for (const question of first) {
      expect(question.left.country.code).not.toBe(question.right.country.code);
      expect(question.left.value).not.toBe(question.right.value);
    }
  });
});

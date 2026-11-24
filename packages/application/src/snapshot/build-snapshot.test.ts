import { INDICATORS, toAreaCode } from "@merid/domain";
import type { Indicator, IndicatorStat, NewsItem, Observation, RunId } from "@merid/domain";
import { describe, expect, it } from "vitest";

import { makeArea } from "../testing/in-memory";
import { buildSnapshot, toFileName } from "./build-snapshot";
import type { SnapshotInput } from "./build-snapshot";

const lifeExpectancy = findIndicator("SP.DYN.LE00.IN");

function findIndicator(id: string): Indicator {
  const indicator = INDICATORS.find((candidate) => candidate.id === id);
  if (!indicator) throw new Error(`Unknown indicator ${id}`);

  return indicator;
}

function makeStat(areaCode: string, rank: number | undefined, value: number): IndicatorStat {
  return {
    indicatorId: lifeExpectancy.id,
    areaCode: toAreaCode(areaCode),
    latestYear: 2024,
    latestValue: value,
    isStale: rank === undefined,
    rank,
    rankTotal: 2,
    regionRank: undefined,
    change1y: undefined,
    change5y: 0.123456789,
    change10y: undefined,
    changeKind: "percent",
    groupWorld: 65.5,
    groupRegion: undefined,
    groupIncome: undefined,
    groupNeighbors: undefined,
    groupSimilar: undefined,
    neighborsBehind: undefined,
    neighborsTotal: undefined,
    isRecord: false,
  };
}

function makeObservation(areaCode: string, year: number, value: number): Observation {
  return {
    indicatorId: lifeExpectancy.id,
    areaCode: toAreaCode(areaCode),
    year,
    value,
    status: null,
  };
}

function makeNews(id: string, createdAt: string, score: number): NewsItem {
  return {
    id,
    type: "record",
    areaCode: toAreaCode("AAA"),
    regionCode: undefined,
    indicatorId: lifeExpectancy.id,
    year: 2024,
    score,
    params: { value: 61 },
    createdAt: new Date(createdAt),
  };
}

function makeInput(overrides: Partial<SnapshotInput> = {}): SnapshotInput {
  return {
    runId: "run-1" as RunId,
    generatedAt: new Date("2026-11-24T00:00:00Z"),
    currentYear: 2026,
    indicators: [lifeExpectancy, findIndicator("SP.POP.TOTL")],
    areas: [makeArea("BBB"), makeArea("AAA"), makeArea("WLD", "world")],
    landBorders: new Map([[toAreaCode("AAA"), [toAreaCode("BBB")]]]),
    stats: [makeStat("BBB", 2, 59), makeStat("AAA", 1, 61)],
    similarAreas: new Map([[toAreaCode("AAA"), [toAreaCode("BBB")]]]),
    observations: [
      makeObservation("AAA", 2024, 61),
      makeObservation("AAA", 2023, 60),
      makeObservation("AAA", 2000, 50),
    ],
    news: [],
    ...overrides,
  };
}

function parse(files: ReadonlyArray<{ path: string; content: string }>, path: string): unknown {
  const file = files.find((candidate) => candidate.path === path);
  if (!file) throw new Error(`Missing file ${path}`);

  return JSON.parse(file.content);
}

describe("buildSnapshot", () => {
  it("n'exporte que les indicateurs qui ont des stats, avec le runId dans meta.json", () => {
    const files = buildSnapshot(makeInput());

    expect(parse(files, "meta.json")).toMatchObject({
      runId: "run-1",
      generatedAt: "2026-11-24T00:00:00.000Z",
      indicators: [{ id: "SP.DYN.LE00.IN", direction: "higher_better" }],
      sources: [{ id: "WB_WDI" }],
    });
    expect(files.map((file) => file.path)).toContain("indicateurs/SP_DYN_LE00_IN.json");
    expect(files.map((file) => file.path)).not.toContain("indicateurs/SP_POP_TOTL.json");
  });

  it("écrit un fichier par pays, trié, avec la série récente arrondie", () => {
    const files = buildSnapshot(makeInput());

    expect(files.map((file) => file.path).filter((path) => path.startsWith("pays/"))).toEqual([
      "pays/AAA.json",
      "pays/BBB.json",
    ]);
    expect(parse(files, "pays/AAA.json")).toMatchObject({
      areaCode: "AAA",
      indicators: {
        "SP.DYN.LE00.IN": {
          year: 2024,
          value: 61,
          rank: 1,
          change5y: 0.1235,
          groups: { world: 65.5 },
          series: [
            [2023, 60],
            [2024, 61],
          ],
        },
      },
    });
  });

  it("classe l'indicateur par rang, les valeurs anciennes en dernier", () => {
    const files = buildSnapshot(
      makeInput({
        stats: [makeStat("CCC", undefined, 40), makeStat("BBB", 2, 59), makeStat("AAA", 1, 61)],
      }),
    );

    expect(parse(files, "indicateurs/SP_DYN_LE00_IN.json")).toMatchObject({
      entries: [{ areaCode: "AAA" }, { areaCode: "BBB" }, { areaCode: "CCC", isStale: true }],
    });
  });

  it("liste voisins et pays semblables dans areas.json", () => {
    const areas = parse(buildSnapshot(makeInput()), "areas.json");

    expect(areas).toEqual([
      expect.objectContaining({ code: "AAA", neighbors: ["BBB"], similar: ["BBB"] }),
      expect.objectContaining({ code: "BBB" }),
      expect.objectContaining({ code: "WLD", type: "world" }),
    ]);
  });

  it("range les actualités de la plus récente à la plus forte et écrit une fiche par actualité", () => {
    const news = [
      makeNews("record-AAA-old", "2026-11-17T00:00:00Z", 0.9),
      makeNews("record-AAA-weak", "2026-11-24T00:00:00Z", 0.3),
      makeNews("record-AAA-strong", "2026-11-24T00:00:00Z", 0.7),
    ];
    const files = buildSnapshot(makeInput({ news }));

    const index = parse(files, "actualites/index.json") as { id: string }[];

    expect(index.map((item) => item.id)).toEqual([
      "record-AAA-strong",
      "record-AAA-weak",
      "record-AAA-old",
    ]);
    expect(files.map((file) => file.path)).toContain("actualites/items/record-AAA-old.json");
  });

  it("produit exactement les mêmes fichiers pour les mêmes entrées", () => {
    expect(buildSnapshot(makeInput())).toEqual(buildSnapshot(makeInput()));
  });
});

describe("toFileName", () => {
  it("remplace les points de l'identifiant", () => {
    expect(toFileName("SP.DYN.LE00.IN")).toBe("SP_DYN_LE00_IN");
  });
});

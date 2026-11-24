import { describe, expect, it } from "vitest";

import { toAreaCode } from "./area";
import type { Area, AreaType } from "./area";
import type { Indicator } from "./indicator";
import { INDICATORS } from "./indicators";
import type { Observation } from "./observation";
import type { AreaCode } from "./shared/brand";
import { computeIndicatorStats } from "./stats";

const code = toAreaCode;
function findInternetUsers(): Indicator {
  const indicator = INDICATORS.find((candidate) => candidate.id === "IT.NET.USER.ZS");
  if (!indicator) throw new Error("Indicator missing");

  return indicator;
}

const internetUsers = findInternetUsers();

function makeArea(areaCode: string, type: AreaType, regionCode?: string): Area {
  return {
    code: code(areaCode),
    iso2: undefined,
    name: areaCode,
    type,
    regionCode: regionCode ? code(regionCode) : undefined,
    incomeCode: undefined,
    capital: undefined,
  };
}

function makeSeries(areaCode: string, values: Record<number, number>): Observation[] {
  return Object.entries(values).map(([year, value]) => ({
    indicatorId: internetUsers.id,
    areaCode: code(areaCode),
    year: Number(year),
    value,
    status: null,
  }));
}

describe("computeIndicatorStats", () => {
  const areas = [
    makeArea("AAA", "country", "REG"),
    makeArea("BBB", "country", "REG"),
    makeArea("CCC", "country", "REG"),
    makeArea("OLD", "country", "REG"),
    makeArea("WLD", "world"),
  ];
  const observations = [
    ...makeSeries("AAA", { 2014: 20, 2023: 60, 2024: 70 }),
    ...makeSeries("BBB", { 2024: 50 }),
    ...makeSeries("CCC", { 2024: 30 }),
    ...makeSeries("OLD", { 2016: 99 }),
    ...makeSeries("WLD", { 2024: 65 }),
  ];
  const landBorders = new Map<AreaCode, ReadonlyArray<AreaCode>>([
    [code("AAA"), [code("BBB"), code("CCC")]],
  ]);

  function statFor(areaCode: string) {
    const stats = computeIndicatorStats({
      indicator: internetUsers,
      observations,
      areas,
      landBorders,
      similarAreas: new Map([[code("AAA"), [code("BBB")]]]),
      currentYear: 2026,
    });

    return stats.find((stat) => stat.areaCode === code(areaCode));
  }

  it("classe les pays à jour et exclut du classement les valeurs de plus de 5 ans", () => {
    expect(statFor("AAA")).toMatchObject({ rank: 1, rankTotal: 3, regionRank: 1 });
    expect(statFor("OLD")).toMatchObject({ isStale: true, rank: undefined, rankTotal: undefined });
  });

  it("compare au monde (agrégat officiel), aux voisins et aux pays semblables", () => {
    expect(statFor("AAA")).toMatchObject({
      groupWorld: 65,
      groupNeighbors: 40,
      groupSimilar: 50,
      neighborsBehind: 2,
      neighborsTotal: 2,
    });
  });

  it("calcule la tendance en points de pourcentage et détecte un record", () => {
    expect(statFor("AAA")).toMatchObject({
      change1y: 10,
      change10y: 50,
      changeKind: "points",
      isRecord: true,
    });
  });

  it("n'ajoute pas les agrégats aux statistiques", () => {
    expect(statFor("WLD")).toBeUndefined();
  });
});

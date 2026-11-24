import { describe, expect, it } from "vitest";

import { toAreaCode } from "./area";
import type { Area } from "./area";
import { findLatestValue } from "./latest-value";
import { resolveNeighbors } from "./neighbors";
import type { Observation } from "./observation";
import { computeRanks } from "./ranking";
import { computeSimilar } from "./similarity";
import type { AreaCode, IndicatorId } from "./shared/brand";
import { median } from "./statistics";
import { computeTrend } from "./trends";

const code = toAreaCode;

function makeObservation(year: number, value: number, areaCode = "SEN"): Observation {
  return {
    indicatorId: "X" as IndicatorId,
    areaCode: code(areaCode),
    year,
    value,
    status: null,
  };
}

function makeCountry(areaCode: string, capital?: { latitude: number; longitude: number }): Area {
  return {
    code: code(areaCode),
    iso2: undefined,
    name: areaCode,
    type: "country",
    regionCode: undefined,
    incomeCode: undefined,
    capital,
  };
}

describe("median", () => {
  it("renvoie la valeur centrale, ou la moyenne des deux centrales", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([])).toBeUndefined();
  });
});

describe("computeRanks", () => {
  const entries = [
    { areaCode: code("AAA"), value: 10 },
    { areaCode: code("BBB"), value: 30 },
    { areaCode: code("CCC"), value: 30 },
    { areaCode: code("DDD"), value: 20 },
  ];

  it("classe les valeurs les plus hautes en premier quand plus haut est meilleur", () => {
    const ranks = computeRanks(entries, "higher_better");

    expect(ranks.get(code("BBB"))).toEqual({ rank: 1, total: 4 });
    expect(ranks.get(code("DDD"))).toEqual({ rank: 3, total: 4 });
    expect(ranks.get(code("AAA"))).toEqual({ rank: 4, total: 4 });
  });

  it("donne le même rang aux ex aequo et saute le suivant", () => {
    const ranks = computeRanks(entries, "higher_better");

    expect(ranks.get(code("BBB"))?.rank).toBe(1);
    expect(ranks.get(code("CCC"))?.rank).toBe(1);
  });

  it("classe les valeurs les plus basses en premier quand plus bas est meilleur", () => {
    const ranks = computeRanks(entries, "lower_better");

    expect(ranks.get(code("AAA"))?.rank).toBe(1);
  });
});

describe("findLatestValue", () => {
  const series = [makeObservation(2015, 1), makeObservation(2020, 2)];

  it("garde la dernière année et marque une valeur de plus de 5 ans comme ancienne", () => {
    expect(findLatestValue(series, 2025)).toEqual({ year: 2020, value: 2, isStale: false });
    expect(findLatestValue(series, 2026)?.isStale).toBe(true);
  });

  it("ignore une valeur de plus de 10 ans", () => {
    expect(findLatestValue(series, 2031)).toBeUndefined();
  });
});

describe("computeTrend", () => {
  const series = [makeObservation(2014, 40), makeObservation(2024, 52)];

  it("exprime l'écart en points de pourcentage pour une unité en pourcentage", () => {
    const trend = computeTrend(series, { year: 2024, value: 52 }, 10, "percent");

    expect(trend).toEqual({ change: 12, kind: "points" });
  });

  it("exprime la variation relative pour les autres unités", () => {
    const trend = computeTrend(series, { year: 2024, value: 52 }, 10, "years");

    expect(trend?.kind).toBe("percent");
    expect(trend?.change).toBeCloseTo(30);
  });

  it("tolère un écart de 2 ans sur dix ans, mais pas sur un an", () => {
    const sparse = [makeObservation(2012, 40), makeObservation(2024, 52)];

    expect(computeTrend(sparse, { year: 2024, value: 52 }, 10, "percent")).toBeDefined();
    expect(computeTrend(sparse, { year: 2024, value: 52 }, 1, "percent")).toBeUndefined();
  });

  it("renvoie rien quand la valeur de départ est nulle pour une variation relative", () => {
    const zeroStart = [makeObservation(2014, 0), makeObservation(2024, 5)];

    expect(computeTrend(zeroStart, { year: 2024, value: 5 }, 10, "years")).toBeUndefined();
  });
});

describe("resolveNeighbors", () => {
  const dakar = { latitude: 14.7, longitude: -17.5 };
  const sen = makeCountry("SEN", dakar);
  const countries = [
    sen,
    makeCountry("GMB", { latitude: 13.5, longitude: -16.6 }),
    makeCountry("MRT", { latitude: 18.1, longitude: -15.9 }),
    makeCountry("FRA", { latitude: 48.9, longitude: 2.3 }),
  ];

  it("garde les voisins terrestres qui ont une valeur", () => {
    const landBorders = new Map<AreaCode, ReadonlyArray<AreaCode>>([
      [code("SEN"), [code("GMB"), code("MRT")]],
    ]);

    const neighbors = resolveNeighbors({
      area: sen,
      landBorders,
      countries,
      hasValue: (areaCode) => areaCode !== code("MRT"),
    });

    expect(neighbors).toEqual(["GMB"]);
  });

  it("se rabat sur les capitales les plus proches quand aucun voisin n'a de valeur", () => {
    const neighbors = resolveNeighbors({
      area: sen,
      landBorders: new Map(),
      countries,
      hasValue: () => true,
    });

    expect(neighbors).toEqual(["GMB", "MRT", "FRA"]);
  });
});

describe("computeSimilar", () => {
  const profiles = [
    { areaCode: code("AAA"), gdpPerCapita: 1_000, population: 10_000_000 },
    { areaCode: code("BBB"), gdpPerCapita: 1_100, population: 11_000_000 },
    { areaCode: code("CCC"), gdpPerCapita: 1_050, population: 10_500_000 },
    { areaCode: code("DDD"), gdpPerCapita: 60_000, population: 300_000 },
  ];

  it("renvoie les profils les plus proches, sans les voisins directs ni le pays lui-même", () => {
    const landBorders = new Map<AreaCode, ReadonlyArray<AreaCode>>([[code("AAA"), [code("BBB")]]]);

    const similar = computeSimilar(profiles, landBorders, 2);

    expect(similar.get(code("AAA"))).toEqual(["CCC", "DDD"]);
  });

  it("ignore les pays sans PIB ou sans population exploitable", () => {
    const withMissing = [...profiles, { areaCode: code("EEE"), gdpPerCapita: 0, population: 5 }];

    const similar = computeSimilar(withMissing, new Map());

    expect(similar.has(code("EEE"))).toBe(false);
  });
});

import { describe, expect, it } from "vitest";

import { toAreaCode } from "./area";
import { computeCoverage } from "./coverage";
import type { Observation } from "./observation";
import type { IndicatorId } from "./shared/brand";

function makeObservation(areaCode: string, year: number): Observation {
  return {
    indicatorId: "SP.POP.TOTL" as IndicatorId,
    areaCode: toAreaCode(areaCode),
    year,
    value: 1,
    status: null,
  };
}

describe("computeCoverage", () => {
  const countryCodes = new Set([toAreaCode("SEN"), toAreaCode("CMR"), toAreaCode("GHA")]);

  it("compte chaque pays une seule fois, même avec plusieurs années", () => {
    const observations = [makeObservation("SEN", 2023), makeObservation("SEN", 2024)];

    const coverage = computeCoverage({ observations, countryCodes, currentYear: 2026 });

    expect(coverage).toBe(1);
  });

  it("ignore les agrégats et les années hors de la fenêtre de 10 ans", () => {
    const observations = [
      makeObservation("WLD", 2024),
      makeObservation("CMR", 2010),
      makeObservation("GHA", 2016),
    ];

    const coverage = computeCoverage({ observations, countryCodes, currentYear: 2026 });

    expect(coverage).toBe(1);
  });
});

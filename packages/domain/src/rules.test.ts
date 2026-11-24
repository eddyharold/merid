import { describe, expect, it } from "vitest";

import { checkBounds } from "./bounds";
import { INDICATORS } from "./indicators";
import type { Observation } from "./observation";
import { isLargeRevision } from "./revision";
import { canTransition } from "./run";
import type { AreaCode, IndicatorId } from "./shared/brand";

function makeObservation(value: number): Observation {
  return {
    indicatorId: "IT.NET.USER.ZS" as IndicatorId,
    areaCode: "SEN" as AreaCode,
    year: 2024,
    value,
    status: null,
  };
}

function findIndicator(id: string) {
  const indicator = INDICATORS.find((candidate) => candidate.id === id);
  if (!indicator) throw new Error(`Unknown indicator in test: ${id}`);

  return indicator;
}

describe("checkBounds", () => {
  it("écarte les pourcentages hors de 0–100, avec une petite tolérance", () => {
    const internet = findIndicator("IT.NET.USER.ZS");
    const observations = [-5, 0, 50, 100.0004, 101].map(makeObservation);

    const { valid, outOfRange } = checkBounds(observations, internet);

    expect(valid.map((observation) => observation.value)).toEqual([0, 50, 100.0004]);
    expect(outOfRange.map((observation) => observation.value)).toEqual([-5, 101]);
  });

  it("ne borne ni la croissance, ni l'inflation, ni le taux d'achèvement du primaire", () => {
    for (const id of ["NY.GDP.MKTP.KD.ZG", "FP.CPI.TOTL.ZG", "SE.PRM.CMPT.ZS"]) {
      const { outOfRange } = checkBounds([makeObservation(250)], findIndicator(id));

      expect(outOfRange).toEqual([]);
    }
  });
});

describe("isLargeRevision", () => {
  const revision = (oldValue: number, newValue: number) => ({
    indicatorId: "X" as IndicatorId,
    areaCode: "SEN" as AreaCode,
    year: 2020,
    oldValue,
    newValue,
  });

  it("signale une révision de plus de 50 % et tolère les autres", () => {
    expect(isLargeRevision(revision(100, 151))).toBe(true);
    expect(isLargeRevision(revision(100, 140))).toBe(false);
    expect(isLargeRevision(revision(100, 40))).toBe(true);
  });

  it("traite une valeur de départ nulle comme une grande révision si elle change", () => {
    expect(isLargeRevision(revision(0, 3))).toBe(true);
    expect(isLargeRevision(revision(0, 0))).toBe(false);
  });
});

describe("canTransition", () => {
  it("n'autorise que le cycle de vie prévu d'un run", () => {
    expect(canTransition("running", "staged")).toBe(true);
    expect(canTransition("staged", "published")).toBe(true);
    expect(canTransition("running", "published")).toBe(false);
    expect(canTransition("published", "rejected")).toBe(false);
  });
});

import { INDICATORS, toAreaCode } from "@merid/domain";
import type { Area, Indicator, RawObservation } from "@merid/domain";
import { describe, expect, it } from "vitest";

import type { Clock, CountrySource, IndicatorCatalog, Logger, ObservationSource } from "../ports";
import { CollectObservations } from "./collect-observations";
import { VerifyIndicators } from "./verify-indicators";

const silentLogger: Logger = { info: () => {}, warn: () => {}, error: () => {} };
const fixedClock: Clock = { now: () => new Date("2026-11-24T00:00:00Z") };

function makeArea(code: string, type: Area["type"]): Area {
  return {
    code: toAreaCode(code),
    iso2: undefined,
    name: code,
    type,
    regionCode: undefined,
    incomeCode: undefined,
  };
}

function makeRow(areaCode: string, year: string): RawObservation {
  return {
    areaCode,
    period: year,
    value: "10",
    status: null,
    sex: "_T",
    age: "_T",
    urbanisation: "_T",
    breakdowns: ["_Z", "_Z", "_Z"],
  };
}

function firstIndicator(): Indicator {
  const indicator = INDICATORS[0];
  if (!indicator) throw new Error("No indicator defined");

  return indicator;
}

describe("VerifyIndicators", () => {
  it("signale les indicateurs absents du catalogue", async () => {
    const [kept, absent] = INDICATORS;
    if (!kept || !absent) throw new Error("Not enough indicators");
    const catalog: IndicatorCatalog = { listIds: async () => new Set([kept.data360Id]) };

    const report = await new VerifyIndicators(catalog, silentLogger).execute([kept, absent]);

    expect(report.missing).toEqual([absent]);
  });
});

describe("CollectObservations", () => {
  const countries: CountrySource = {
    fetchAreas: async () => [
      makeArea("SEN", "country"),
      makeArea("CMR", "country"),
      makeArea("WLD", "world"),
    ],
  };

  it("marque un indicateur publiable quand la couverture atteint le minimum", async () => {
    const indicator: Indicator = { ...firstIndicator(), minCoverage: 2 };
    const source: ObservationSource = {
      fetch: async () => [makeRow("SEN", "2024"), makeRow("CMR", "2023"), makeRow("WLD", "2024")],
    };

    const [collection] = await new CollectObservations(
      source,
      countries,
      fixedClock,
      silentLogger,
    ).execute([indicator]);

    expect(collection?.coverage).toBe(2);
    expect(collection?.isPublishable).toBe(true);
  });

  it("exclut un indicateur dont la couverture est insuffisante", async () => {
    const indicator: Indicator = { ...firstIndicator(), minCoverage: 100 };
    const source: ObservationSource = { fetch: async () => [makeRow("SEN", "2024")] };

    const [collection] = await new CollectObservations(
      source,
      countries,
      fixedClock,
      silentLogger,
    ).execute([indicator]);

    expect(collection?.isPublishable).toBe(false);
  });
});

import { describe, expect, it } from "vitest";

import { INDICATORS } from "./indicators";
import { cleanRows } from "./observation";
import type { RawObservation } from "./observation";

function findIndicator(id: string) {
  const indicator = INDICATORS.find((candidate) => candidate.id === id);
  if (!indicator) throw new Error(`Unknown indicator in test: ${id}`);

  return indicator;
}

function makeRow(overrides: Partial<RawObservation> = {}): RawObservation {
  return {
    areaCode: "SEN",
    period: "2024",
    value: "54.2",
    status: "A",
    sex: "_T",
    age: "_T",
    urbanisation: "_T",
    breakdowns: ["_Z", "_Z", "_Z"],
    ...overrides,
  };
}

describe("cleanRows", () => {
  const internetUsers = findIndicator("IT.NET.USER.ZS");

  it("convertit la valeur texte en nombre et la période en année", () => {
    const rows = [makeRow({ period: "2024", value: "54.2" })];

    const observations = cleanRows(rows, internetUsers);

    expect(observations).toEqual([
      { indicatorId: internetUsers.id, areaCode: "SEN", year: 2024, value: 54.2, status: "A" },
    ]);
  });

  it("écarte les valeurs nulles ou vides au lieu de les convertir en zéro", () => {
    const rows = [makeRow({ value: null }), makeRow({ value: "  " }), makeRow({ value: "0" })];

    const observations = cleanRows(rows, internetUsers);

    expect(observations.map((observation) => observation.value)).toEqual([0]);
  });

  it("écarte les ventilations par sexe, milieu et autres dimensions", () => {
    const rows = [
      makeRow({ sex: "F" }),
      makeRow({ urbanisation: "URB" }),
      makeRow({ breakdowns: ["INCOME_GE_Q3", "_Z", "_Z"] }),
      makeRow(),
    ];

    const observations = cleanRows(rows, internetUsers);

    expect(observations).toHaveLength(1);
  });

  it("ne garde que la tranche d'âge attendue par l'indicateur", () => {
    const youthUnemployment = findIndicator("SL.UEM.1524.ZS");
    const rows = [makeRow({ age: "Y15T24" }), makeRow({ age: "_T" })];

    const observations = cleanRows(rows, youthUnemployment);

    expect(observations).toHaveLength(1);
  });

  it("garde la ventilation qui définit l'indicateur (femmes, milieu urbain)", () => {
    const womenWithAccount = findIndicator("FX.OWN.TOTL.FE.ZS");
    const urbanShare = findIndicator("SP.URB.TOTL.IN.ZS");

    const womenRows = cleanRows([makeRow({ sex: "F" }), makeRow({ sex: "_T" })], womenWithAccount);
    const urbanRows = cleanRows([makeRow({ urbanisation: "URB" }), makeRow()], urbanShare);

    expect(womenRows).toHaveLength(1);
    expect(urbanRows).toHaveLength(1);
  });

  it("écarte les codes de zone invalides et les valeurs non numériques", () => {
    const rows = [
      makeRow({ areaCode: "sen" }),
      makeRow({ value: "n/a" }),
      makeRow({ period: "abcd" }),
    ];

    const observations = cleanRows(rows, internetUsers);

    expect(observations).toEqual([]);
  });
});

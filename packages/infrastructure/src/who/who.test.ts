import { cleanRows, INDICATORS } from "@merid/domain";
import { describe, expect, it } from "vitest";

import { WhoIndicatorCatalog } from "./who-indicator-catalog";
import { WhoObservationSource } from "./who-observation-source";

const NO_WAIT = { maxAttempts: 2, baseDelayMs: 0, timeoutMs: 1_000 };

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

function urlOf(input: Parameters<typeof fetch>[0]): string {
  if (typeof input === "string") return input;

  return input instanceof URL ? input.href : input.url;
}

function indicatorById(id: string) {
  const indicator = INDICATORS.find((candidate) => candidate.id === id);
  if (!indicator) throw new Error(`${id} is not defined`);

  return indicator;
}

function row(overrides: Record<string, unknown>) {
  return {
    SpatialDim: "SEN",
    TimeDim: 2023,
    Dim1Type: null,
    Dim1: null,
    Dim2: null,
    Dim3: null,
    NumericValue: 50,
    ...overrides,
  };
}

describe("WhoObservationSource", () => {
  it("demande uniquement les pays", async () => {
    let requested = new URL("https://invalid.example");
    const http: typeof fetch = async (input) => {
      requested = new URL(urlOf(input));

      return jsonResponse({ value: [] });
    };

    await new WhoObservationSource({ http, retry: NO_WAIT }).fetch(indicatorById("WHS4_100"));

    expect(requested.pathname).toBe("/api/WHS4_100");
    expect(requested.searchParams.get("$filter")).toBe("SpatialDimType eq 'COUNTRY'");
  });

  it("ne garde que le total des deux sexes et l'âge de l'indicateur", async () => {
    const adults = { Dim1Type: "SEX", Dim2: "AGEGROUP_YEARS18-PLUS" };
    const http: typeof fetch = async () =>
      jsonResponse({
        value: [
          row({ ...adults, Dim1: "SEX_BTSX", NumericValue: 10 }),
          row({ ...adults, Dim1: "SEX_FMLE", NumericValue: 12 }),
          row({ ...adults, Dim1: "SEX_BTSX", Dim2: "AGEGROUP_YEARS5-19", NumericValue: 3 }),
        ],
      });
    const indicator = indicatorById("NCD_BMI_30A");

    const rows = await new WhoObservationSource({ http, retry: NO_WAIT }).fetch(indicator);
    const observations = cleanRows(rows, indicator);

    expect(observations.map((observation) => observation.value)).toEqual([10]);
  });

  it("écarte une première dimension qui n'est pas le sexe, sauf si elle est un total", async () => {
    const http: typeof fetch = async () =>
      jsonResponse({
        value: [
          row({ Dim1Type: "RESIDENCEAREATYPE", Dim1: "RESIDENCEAREATYPE_URB", NumericValue: 1 }),
        ],
      });
    const indicator = indicatorById("WHS4_100");

    const rows = await new WhoObservationSource({ http, retry: NO_WAIT }).fetch(indicator);

    expect(cleanRows(rows, indicator)).toEqual([]);
  });

  it("garde les valeurs nulles pour que le nettoyage les écarte", async () => {
    const http: typeof fetch = async () => jsonResponse({ value: [row({ NumericValue: null })] });
    const indicator = indicatorById("WHS4_100");

    const rows = await new WhoObservationSource({ http, retry: NO_WAIT }).fetch(indicator);

    expect(rows[0]?.value).toBeNull();
    expect(cleanRows(rows, indicator)).toEqual([]);
  });
});

describe("WhoIndicatorCatalog", () => {
  it("liste les codes d'indicateurs du GHO", async () => {
    const http: typeof fetch = async () =>
      jsonResponse({ value: [{ IndicatorCode: "WHS4_100" }, { IndicatorCode: "RS_198" }] });

    const ids = await new WhoIndicatorCatalog({ http, retry: NO_WAIT }).listIds();

    expect(ids).toEqual(new Set(["WHS4_100", "RS_198"]));
  });
});

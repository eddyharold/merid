import { INDICATORS } from "@merid/domain";
import { describe, expect, it } from "vitest";

import { WorldBankV2CountrySource } from "../worldbank-v2/worldbank-v2-country-source";
import { Data360IndicatorCatalog } from "./data360-indicator-catalog";
import { Data360ObservationSource } from "./data360-observation-source";

const NO_WAIT = { maxAttempts: 3, baseDelayMs: 0, timeoutMs: 1_000 };

function urlOf(input: Parameters<typeof fetch>[0]): string {
  if (typeof input === "string") return input;

  return input instanceof URL ? input.href : input.url;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

function makeRows(count: number, areaCode = "SEN") {
  return Array.from({ length: count }, (_, index) => ({
    REF_AREA: areaCode,
    TIME_PERIOD: String(1960 + index),
    OBS_VALUE: "1.5",
    SEX: "_T",
    AGE: "_T",
    URBANISATION: "_T",
    COMP_BREAKDOWN_1: "_Z",
  }));
}

function firstIndicator() {
  const indicator = INDICATORS[0];
  if (!indicator) throw new Error("No indicator defined");

  return indicator;
}

describe("Data360ObservationSource", () => {
  it("pagine par 1 000 lignes jusqu'à une page incomplète", async () => {
    const requestedSkips: string[] = [];
    const pages = [makeRows(1_000), makeRows(3)];
    const http: typeof fetch = async (input) => {
      requestedSkips.push(new URL(urlOf(input)).searchParams.get("skip") ?? "");

      return jsonResponse({ value: pages.shift() ?? [] });
    };
    const source = new Data360ObservationSource({ http, delayBetweenPagesMs: 0, retry: NO_WAIT });

    const rows = await source.fetch(firstIndicator());

    expect(rows).toHaveLength(1_003);
    expect(requestedSkips).toEqual(["0", "1000"]);
  });

  it("réessaie après une erreur serveur puis réussit", async () => {
    const responses = [new Response("", { status: 503 }), jsonResponse({ value: makeRows(2) })];
    const http: typeof fetch = async () => responses.shift() ?? jsonResponse({ value: [] });
    const source = new Data360ObservationSource({ http, delayBetweenPagesMs: 0, retry: NO_WAIT });

    const rows = await source.fetch(firstIndicator());

    expect(rows).toHaveLength(2);
  });

  it("échoue tout de suite sur une erreur client", async () => {
    const http: typeof fetch = async () => new Response("", { status: 404 });
    const source = new Data360ObservationSource({ http, delayBetweenPagesMs: 0, retry: NO_WAIT });

    await expect(source.fetch(firstIndicator())).rejects.toThrow("HTTP 404");
  });

  it("transmet les valeurs absentes comme null", async () => {
    const row = { REF_AREA: "SEN", TIME_PERIOD: "2024", OBS_VALUE: null };
    const http: typeof fetch = async () => jsonResponse({ value: [row] });
    const source = new Data360ObservationSource({ http, delayBetweenPagesMs: 0, retry: NO_WAIT });

    const [rawRow] = await source.fetch(firstIndicator());

    expect(rawRow?.value).toBeNull();
  });
});

describe("Data360IndicatorCatalog", () => {
  it("renvoie l'ensemble des identifiants d'une base", async () => {
    const http: typeof fetch = async () => jsonResponse(["WB_WDI_A", "WB_WDI_B"]);

    const ids = await new Data360IndicatorCatalog({ http, retry: NO_WAIT }).listIds("WB_WDI");

    expect([...ids]).toEqual(["WB_WDI_A", "WB_WDI_B"]);
  });
});

describe("WorldBankV2CountrySource", () => {
  const countryRow = (id: string, regionId: string, incomeId: string) => ({
    id,
    iso2Code: id.slice(0, 2),
    name: `${id} `,
    region: { id: regionId },
    incomeLevel: { id: incomeId },
    latitude: regionId === "NA" ? "" : "14.7",
    longitude: regionId === "NA" ? "" : "-17.4",
  });

  it("distingue pays, monde, régions et groupes de revenu", async () => {
    const body = [
      { page: 1 },
      [
        countryRow("SEN", "SSF", "LMC"),
        countryRow("WLD", "NA", "NA"),
        countryRow("SSF", "NA", "NA"),
        countryRow("LMC", "NA", "NA"),
        countryRow("EMU", "NA", "NA"),
      ],
    ];
    const http: typeof fetch = async () => jsonResponse(body);

    const areas = await new WorldBankV2CountrySource({ http, retry: NO_WAIT }).fetchAreas();

    expect(areas.map((area) => [area.code, area.type])).toEqual([
      ["SEN", "country"],
      ["WLD", "world"],
      ["SSF", "region"],
      ["LMC", "income_group"],
      ["EMU", "other_aggregate"],
    ]);
    expect(areas[0]).toMatchObject({
      name: "SEN",
      regionCode: "SSF",
      incomeCode: "LMC",
      capital: { latitude: 14.7, longitude: -17.4 },
    });
    expect(areas[1]?.capital).toBeUndefined();
  });
});

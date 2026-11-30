import { INDICATORS } from "@merid/domain";
import { describe, expect, it } from "vitest";

import { ImfIndicatorCatalog } from "./imf-indicator-catalog";
import { ImfObservationSource } from "./imf-observation-source";

const NO_WAIT = { maxAttempts: 2, baseDelayMs: 0, timeoutMs: 1_000 };
const clock = { now: () => new Date("2026-11-30T00:00:00Z") };

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

function debtIndicator() {
  const indicator = INDICATORS.find((candidate) => candidate.id === "GGXWDG_NGDP");
  if (!indicator) throw new Error("GGXWDG_NGDP is not defined");

  return indicator;
}

describe("ImfObservationSource", () => {
  it("écarte les années de l'année en cours et suivantes (projections)", async () => {
    const http: typeof fetch = async () =>
      jsonResponse({
        values: { GGXWDG_NGDP: { SEN: { "2024": 99.5, "2025": 101.2, "2026": 103, "2031": 90 } } },
      });
    const source = new ImfObservationSource({ clock, http, retry: NO_WAIT });

    const rows = await source.fetch(debtIndicator());

    expect(rows.map((row) => row.period)).toEqual(["2024", "2025"]);
    expect(rows[1]).toMatchObject({ areaCode: "SEN", value: "101.2" });
  });

  it("garde les valeurs nulles pour que le nettoyage les écarte", async () => {
    const http: typeof fetch = async () =>
      jsonResponse({ values: { GGXWDG_NGDP: { SEN: { "2024": null } } } });
    const source = new ImfObservationSource({ clock, http, retry: NO_WAIT });

    const rows = await source.fetch(debtIndicator());

    expect(rows[0]?.value).toBeNull();
  });

  it("ignore l'entrée nulle que le FMI ajoute à côté de la série", async () => {
    const http: typeof fetch = async () =>
      jsonResponse({ values: { GGXWDG_NGDP: { SEN: { "2024": 5 } }, "": null } });
    const source = new ImfObservationSource({ clock, http, retry: NO_WAIT });

    expect(await source.fetch(debtIndicator())).toHaveLength(1);
  });

  it("renvoie aucune ligne quand la série est absente de la réponse", async () => {
    const http: typeof fetch = async () => jsonResponse({ values: {} });
    const source = new ImfObservationSource({ clock, http, retry: NO_WAIT });

    expect(await source.fetch(debtIndicator())).toEqual([]);
  });

  it("échoue bruyamment sur une page HTML au lieu de JSON", async () => {
    const http: typeof fetch = async () => new Response("<HTML></HTML>", { status: 200 });
    const source = new ImfObservationSource({ clock, http, retry: NO_WAIT });

    await expect(source.fetch(debtIndicator())).rejects.toThrow();
  });
});

describe("ImfIndicatorCatalog", () => {
  it("liste les codes du catalogue DataMapper", async () => {
    const http: typeof fetch = async () =>
      jsonResponse({ indicators: { PCPIPCH: {}, GGXWDG_NGDP: {} } });

    const ids = await new ImfIndicatorCatalog({ http, retry: NO_WAIT }).listIds();

    expect(ids).toEqual(new Set(["PCPIPCH", "GGXWDG_NGDP"]));
  });
});

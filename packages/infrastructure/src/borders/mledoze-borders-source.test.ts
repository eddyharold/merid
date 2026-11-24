import { describe, expect, it } from "vitest";

import { MledozeBordersSource } from "./mledoze-borders-source";

const NO_WAIT = { maxAttempts: 1, baseDelayMs: 0, timeoutMs: 1_000 };

describe("MledozeBordersSource", () => {
  const countries = [
    { cca3: "SEN", borders: ["GMB", "MRT"] },
    { cca3: "UNK", borders: ["ALB"] },
    { cca3: "ALB", borders: ["UNK"] },
    { cca3: "ISL", borders: [] },
  ];
  const http: typeof fetch = () => Promise.resolve(new Response(JSON.stringify(countries)));

  it("renvoie les frontières terrestres par pays, îles comprises", async () => {
    const borders = await new MledozeBordersSource({ http, retry: NO_WAIT }).fetchBorders();

    expect(borders.get("SEN" as never)).toEqual(["GMB", "MRT"]);
    expect(borders.get("ISL" as never)).toEqual([]);
  });

  it("remplace le code UNK du Kosovo par XKX, côté pays et côté voisins", async () => {
    const borders = await new MledozeBordersSource({ http, retry: NO_WAIT }).fetchBorders();

    expect(borders.get("XKX" as never)).toEqual(["ALB"]);
    expect(borders.get("ALB" as never)).toEqual(["XKX"]);
    expect(borders.has("UNK" as never)).toBe(false);
  });
});

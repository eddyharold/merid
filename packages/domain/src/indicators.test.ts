import { describe, expect, it } from "vitest";

import { INDICATORS } from "./indicators";

describe("INDICATORS", () => {
  it("compte 23 indicateurs aux identifiants uniques", () => {
    const ids = new Set(INDICATORS.map((indicator) => indicator.id));

    expect(INDICATORS).toHaveLength(23);
    expect(ids.size).toBe(23);
  });

  it("dérive l'identifiant Data360 du code WDI", () => {
    const lifeExpectancy = INDICATORS.find((indicator) => indicator.id === "SP.DYN.LE00.IN");

    expect(lifeExpectancy?.data360Id).toBe("WB_WDI_SP_DYN_LE00_IN");
  });
});

import { describe, expect, it } from "vitest";

import { INDICATORS } from "./indicators";

describe("INDICATORS", () => {
  it("compte 29 indicateurs aux identifiants uniques", () => {
    const ids = new Set(INDICATORS.map((indicator) => indicator.id));

    expect(INDICATORS).toHaveLength(29);
    expect(ids.size).toBe(29);
  });

  it("dérive l'identifiant Data360 du code WDI", () => {
    const lifeExpectancy = INDICATORS.find((indicator) => indicator.id === "SP.DYN.LE00.IN");

    expect(lifeExpectancy?.data360Id).toBe("WB_WDI_SP_DYN_LE00_IN");
  });

  it("garde le code du FMI tel quel et place ces séries hors du rang global", () => {
    const debt = INDICATORS.find((indicator) => indicator.id === "GGXWDG_NGDP");

    expect(debt?.databaseId).toBe("IMF_WEO");
    expect(debt?.data360Id).toBe("GGXWDG_NGDP");
    expect(debt?.direction).toBe("neutral");
  });
});

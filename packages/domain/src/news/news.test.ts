import { describe, expect, it } from "vitest";

import { toAreaCode } from "../area";
import type { Area } from "../area";
import { INDICATORS } from "../indicators";
import type { Indicator } from "../indicator";
import type { AreaCode, IndicatorId } from "../shared/brand";
import type { IndicatorStat } from "../stats";
import { DEFAULT_DETECTORS } from "./detectors/index";
import { milestoneDetector } from "./detectors/milestone";
import { neighborOvertakeDetector } from "./detectors/neighbor-overtake";
import { newDataDetector } from "./detectors/new-data";
import { rankChangeDetector } from "./detectors/rank-change";
import { recordDetector } from "./detectors/record";
import { regionalLeadDetector } from "./detectors/regional-lead";
import { revisionDetector } from "./detectors/revision";
import { capPerArea, interleaveByRegion, newsId } from "./selection";
import type { DetectionContext, NewsCandidate } from "./types";

const code = toAreaCode;

function findIndicator(id: string): Indicator {
  const indicator = INDICATORS.find((candidate) => candidate.id === id);
  if (!indicator) throw new Error(`Unknown indicator in test: ${id}`);

  return indicator;
}

function makeStat(areaCode: string, overrides: Partial<IndicatorStat> = {}): IndicatorStat {
  return {
    indicatorId: "IT.NET.USER.ZS" as IndicatorId,
    areaCode: code(areaCode),
    latestYear: 2023,
    latestValue: 40,
    isStale: false,
    rank: 50,
    rankTotal: 190,
    regionRank: 5,
    change1y: undefined,
    change5y: undefined,
    change10y: undefined,
    changeKind: undefined,
    groupWorld: undefined,
    groupRegion: undefined,
    groupIncome: undefined,
    groupNeighbors: undefined,
    groupSimilar: undefined,
    neighborsBehind: undefined,
    neighborsTotal: undefined,
    isRecord: false,
    ...overrides,
  };
}

function makeContext(
  previous: IndicatorStat[],
  current: IndicatorStat[],
  indicator: Indicator = findIndicator("IT.NET.USER.ZS"),
  landBorders: DetectionContext["landBorders"] = new Map(),
): DetectionContext {
  const areas = new Map<AreaCode, Area>(
    [...previous, ...current].map((stat) => [
      stat.areaCode,
      {
        code: stat.areaCode,
        iso2: undefined,
        name: stat.areaCode,
        type: "country",
        regionCode: code("SSF"),
        incomeCode: undefined,
        capital: undefined,
      },
    ]),
  );

  return {
    indicator,
    previous: new Map(previous.map((stat) => [stat.areaCode, stat])),
    current: new Map(current.map((stat) => [stat.areaCode, stat])),
    areas,
    landBorders,
  };
}

describe("rankChangeDetector", () => {
  it("publie un gain d'au moins 5 places quand une nouvelle année est publiée", () => {
    const context = makeContext(
      [makeStat("SEN", { rank: 60 })],
      [makeStat("SEN", { rank: 52, latestYear: 2024, latestValue: 45 })],
    );

    const [candidate] = rankChangeDetector.detect(context);

    expect(candidate).toMatchObject({
      type: "rank_change",
      areaCode: "SEN",
      year: 2024,
      params: { direction: "up", places: 8, rank: 52, total: 190 },
    });
  });

  it("ne publie rien si la valeur du pays n'a pas changé d'année, même si le rang bouge", () => {
    const context = makeContext([makeStat("SEN", { rank: 60 })], [makeStat("SEN", { rank: 40 })]);

    expect(rankChangeDetector.detect(context)).toEqual([]);
  });

  it("ignore les variations de moins de 5 places et les valeurs anciennes", () => {
    const context = makeContext(
      [makeStat("SEN", { rank: 60 }), makeStat("CMR", { rank: 60 })],
      [
        makeStat("SEN", { rank: 57, latestYear: 2024 }),
        makeStat("CMR", { rank: undefined, rankTotal: undefined, isStale: true, latestYear: 2024 }),
      ],
    );

    expect(rankChangeDetector.detect(context)).toEqual([]);
  });

  it("signale un recul avec la direction « down »", () => {
    const context = makeContext(
      [makeStat("SEN", { rank: 50 })],
      [makeStat("SEN", { rank: 58, latestYear: 2024 })],
    );

    expect(rankChangeDetector.detect(context)[0]?.params).toMatchObject({ direction: "down" });
  });
});

describe("revisionDetector", () => {
  it("signale une valeur corrigée pour la même année, sans parler de progrès", () => {
    const context = makeContext(
      [makeStat("SEN", { latestValue: 40 })],
      [makeStat("SEN", { latestValue: 42 })],
    );

    const [candidate] = revisionDetector.detect(context);

    expect(candidate).toMatchObject({
      type: "revision",
      params: { oldValue: 40, newValue: 42 },
    });
    expect(rankChangeDetector.detect(context)).toEqual([]);
  });

  it("ne dit rien quand la valeur est identique", () => {
    const context = makeContext([makeStat("SEN")], [makeStat("SEN")]);

    expect(revisionDetector.detect(context)).toEqual([]);
  });
});

describe("milestoneDetector", () => {
  it("détecte le passage du seuil de 50 %", () => {
    const context = makeContext(
      [makeStat("CMR", { latestValue: 47 })],
      [makeStat("CMR", { latestValue: 52, latestYear: 2024 })],
    );

    const [candidate] = milestoneDetector.detect(context);

    expect(candidate?.params).toEqual({ kind: "threshold", threshold: 50 });
  });

  it("détecte l'entrée dans le top 20 si aucun seuil n'est franchi", () => {
    const context = makeContext(
      [makeStat("GHA", { rank: 25 })],
      [makeStat("GHA", { rank: 18, latestYear: 2024, latestValue: 41 })],
    );

    const [candidate] = milestoneDetector.detect(context);

    expect(candidate?.params).toMatchObject({ kind: "top", top: 20 });
  });

  it("n'applique rien aux indicateurs neutres", () => {
    const population = findIndicator("SP.POP.TOTL");
    const context = makeContext(
      [makeStat("SEN", { rank: 25 })],
      [makeStat("SEN", { rank: 5, latestYear: 2024 })],
      population,
    );

    expect(milestoneDetector.detect(context)).toEqual([]);
    expect(recordDetector.detect(context)).toEqual([]);
  });
});

describe("recordDetector", () => {
  it("publie un record seulement avec une nouvelle année", () => {
    const withNewYear = makeContext(
      [makeStat("RWA")],
      [makeStat("RWA", { isRecord: true, latestYear: 2024 })],
    );
    const sameYear = makeContext([makeStat("RWA")], [makeStat("RWA", { isRecord: true })]);

    expect(recordDetector.detect(withNewYear)).toHaveLength(1);
    expect(recordDetector.detect(sameYear)).toEqual([]);
  });
});

describe("neighborOvertakeDetector", () => {
  const borders = new Map<AreaCode, ReadonlyArray<AreaCode>>([
    [code("GHA"), [code("CIV"), code("TGO")]],
  ]);

  it("détecte le pays qui passe devant un voisin et nomme ce voisin", () => {
    const context = makeContext(
      [makeStat("GHA", { latestValue: 38 }), makeStat("CIV", { latestValue: 40 })],
      [
        makeStat("GHA", { latestValue: 44, latestYear: 2024 }),
        makeStat("CIV", { latestValue: 41, latestYear: 2024 }),
      ],
      findIndicator("IT.NET.USER.ZS"),
      borders,
    );

    const [candidate] = neighborOvertakeDetector.detect(context);

    expect(candidate).toMatchObject({ areaCode: "GHA", params: { neighborCode: "CIV" } });
  });

  it("ne détecte rien si le pays était déjà devant", () => {
    const context = makeContext(
      [makeStat("GHA", { latestValue: 45 }), makeStat("CIV", { latestValue: 40 })],
      [
        makeStat("GHA", { latestValue: 47, latestYear: 2024 }),
        makeStat("CIV", { latestValue: 41, latestYear: 2024 }),
      ],
      findIndicator("IT.NET.USER.ZS"),
      borders,
    );

    expect(neighborOvertakeDetector.detect(context)).toEqual([]);
  });
});

describe("regionalLeadDetector", () => {
  it("détecte la prise de la première place régionale", () => {
    const context = makeContext(
      [makeStat("KEN", { regionRank: 2 })],
      [makeStat("KEN", { regionRank: 1, latestYear: 2024 })],
    );

    expect(regionalLeadDetector.detect(context)).toHaveLength(1);
  });

  it("ne dit rien si le pays était déjà premier", () => {
    const context = makeContext(
      [makeStat("KEN", { regionRank: 1 })],
      [makeStat("KEN", { regionRank: 1, latestYear: 2024 })],
    );

    expect(regionalLeadDetector.detect(context)).toEqual([]);
  });
});

describe("newDataDetector", () => {
  function makeUpdatedCountries(count: number) {
    const codes = Array.from({ length: count }, (_, index) => `C${String(index).padStart(2, "0")}`);

    return makeContext(
      codes.map((areaCode) => makeStat(areaCode)),
      codes.map((areaCode) => makeStat(areaCode, { latestYear: 2024 })),
    );
  }

  it("annonce les nouvelles données au niveau mondial à partir de 5 pays", () => {
    const [candidate] = newDataDetector.detect(makeUpdatedCountries(6));

    expect(candidate).toMatchObject({ areaCode: undefined, year: 2024, params: { countries: 6 } });
  });

  it("reste silencieux quand trop peu de pays ont publié", () => {
    expect(newDataDetector.detect(makeUpdatedCountries(3))).toEqual([]);
  });
});

describe("DEFAULT_DETECTORS", () => {
  it("n'émet aucun texte ni emoji : seulement des identifiants et des nombres", () => {
    const context = makeContext(
      [makeStat("SEN", { rank: 60, latestValue: 47 })],
      [makeStat("SEN", { rank: 50, latestYear: 2024, latestValue: 52, isRecord: true })],
    );

    const params = DEFAULT_DETECTORS.flatMap((detector) => detector.detect(context)).flatMap(
      (candidate) => Object.values(candidate.params),
    );

    const strings = params.filter((value): value is string => typeof value === "string");
    expect(strings.every((value) => /^[a-z_A-Z0-9]+$/.test(value))).toBe(true);
  });
});

describe("sélection", () => {
  function makeCandidate(
    areaCode: string | undefined,
    score: number,
    regionCode?: string,
  ): NewsCandidate {
    return {
      type: "record",
      areaCode: areaCode ? code(areaCode) : undefined,
      regionCode: regionCode ? code(regionCode) : undefined,
      indicatorId: "IT.NET.USER.ZS" as IndicatorId,
      year: 2024,
      score,
      params: {},
    };
  }

  it("construit un identifiant stable : type, pays, indicateur, année", () => {
    expect(newsId(makeCandidate("SEN", 1))).toBe("record-SEN-IT.NET.USER.ZS-2024");
    expect(newsId(makeCandidate(undefined, 1))).toBe("record-WLD-IT.NET.USER.ZS-2024");
  });

  it("garde au plus 3 actualités par pays, les plus fortes d'abord, et toutes les mondiales", () => {
    const items = [
      makeCandidate("SEN", 0.1),
      makeCandidate("SEN", 0.9),
      makeCandidate("SEN", 0.5),
      makeCandidate("SEN", 0.7),
      makeCandidate(undefined, 0.2),
    ];

    const kept = capPerArea(items, 3);

    expect(kept.filter((item) => item.areaCode === "SEN").map((item) => item.score)).toEqual([
      0.9, 0.7, 0.5,
    ]);
    expect(kept.some((item) => item.areaCode === undefined)).toBe(true);
  });

  it("alterne les régions pour qu'aucune ne domine le fil", () => {
    const items = [
      makeCandidate("AAA", 0.9, "SSF"),
      makeCandidate("BBB", 0.8, "SSF"),
      makeCandidate("CCC", 0.7, "SSF"),
      makeCandidate("DDD", 0.1, "LCN"),
      makeCandidate("EEE", 0.05, "LCN"),
    ];

    const regions = interleaveByRegion(items).map((item) => item.regionCode);

    expect(regions).toEqual(["SSF", "LCN", "SSF", "LCN", "SSF"]);
  });
});

describe("score des changements de rang", () => {
  it("croît avec le nombre de places et reste comparable aux autres types d'actualités", () => {
    const small = makeContext(
      [makeStat("SEN", { rank: 60 })],
      [makeStat("SEN", { rank: 54, latestYear: 2024 })],
    );
    const large = makeContext(
      [makeStat("SEN", { rank: 100 })],
      [makeStat("SEN", { rank: 40, latestYear: 2024 })],
    );

    const smallScore = rankChangeDetector.detect(small)[0]?.score ?? 0;
    const largeScore = rankChangeDetector.detect(large)[0]?.score ?? 0;

    expect(largeScore).toBeGreaterThan(smallScore);
    expect(smallScore).toBeGreaterThan(0.1);
  });
});

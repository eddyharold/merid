import { DEFAULT_DETECTORS, INDICATORS } from "@merid/domain";
import type { Indicator, RawObservation, RunId } from "@merid/domain";
import { describe, expect, it } from "vitest";

import {
  BlockingRevisionError,
  InvalidRunTransitionError,
  MissingSimilarityDataError,
} from "../errors";
import type { IndicatorCatalog, ObservationSource, ReferenceData } from "../ports";
import {
  InMemoryAreaRepository,
  InMemoryIndicatorRepository,
  InMemoryNewsRepository,
  InMemoryObservationRepository,
  InMemoryReferenceData,
  InMemoryRunRepository,
  InMemoryStatsRepository,
  fixedClock,
  makeArea,
  silentLogger,
} from "../testing/in-memory";
import { CollectObservations } from "./collect-observations";
import { DetectNews } from "./detect-news";
import type { IndicatorCollection } from "./collect-observations";
import { ComputeStats } from "./compute-stats";
import { IngestObservations } from "./ingest-observations";
import { PublishRun, RejectRun } from "./publish-run";
import { RunWeeklyUpdate } from "./run-weekly-update";
import { SyncReferenceData } from "./sync-reference-data";
import { ValidateRun } from "./validate-run";
import { VerifyIndicators } from "./verify-indicators";

function findIndicator(id: string): Indicator {
  const indicator = INDICATORS.find((candidate) => candidate.id === id);
  if (!indicator) throw new Error(`Unknown indicator in test: ${id}`);

  return indicator;
}

function makeRow(areaCode: string, year: string, value = "10"): RawObservation {
  return {
    areaCode,
    period: year,
    value,
    status: null,
    sex: "_T",
    age: "_T",
    urbanisation: "_T",
    breakdowns: ["_Z", "_Z", "_Z"],
  };
}

function makeCollection(
  indicatorId: string,
  rows: ReadonlyArray<[string, number]>,
): IndicatorCollection {
  const indicator = findIndicator(indicatorId);

  return {
    indicator,
    observations: rows.map(([areaCode, value]) => ({
      indicatorId: indicator.id,
      areaCode: makeArea(areaCode).code,
      year: 2024,
      value,
      status: null,
    })),
    coverage: rows.length,
    isPublishable: true,
  };
}

const reference: ReferenceData = {
  areas: [makeArea("AAA"), makeArea("BBB"), makeArea("WLD", "world")],
  landBorders: new Map(),
};
const referenceSource = new InMemoryReferenceData(reference);

describe("VerifyIndicators", () => {
  it("signale les indicateurs absents du catalogue", async () => {
    const [kept, absent] = INDICATORS;
    if (!kept || !absent) throw new Error("Not enough indicators");
    const catalog: IndicatorCatalog = {
      listIds: () => Promise.resolve(new Set([kept.data360Id])),
    };

    const report = await new VerifyIndicators(catalog, silentLogger).execute([kept, absent]);

    expect(report.missing).toEqual([absent]);
  });
});

describe("CollectObservations", () => {
  function collect(rows: RawObservation[], minCoverage: number) {
    const source: ObservationSource = { fetch: () => Promise.resolve(rows) };
    const collector = new CollectObservations(source, referenceSource, fixedClock(), silentLogger);

    return collector.execute([{ ...findIndicator("SP.DYN.LE00.IN"), minCoverage }]);
  }

  it("marque un indicateur publiable quand la couverture atteint le minimum", async () => {
    const rows = [makeRow("AAA", "2024"), makeRow("BBB", "2023"), makeRow("WLD", "2024")];

    const [collection] = await collect(rows, 2);

    expect(collection?.coverage).toBe(2);
    expect(collection?.isPublishable).toBe(true);
  });

  it("exclut un indicateur dont la couverture est insuffisante", async () => {
    const [collection] = await collect([makeRow("AAA", "2024")], 100);

    expect(collection?.isPublishable).toBe(false);
  });
});

describe("ComputeStats", () => {
  const stats = new ComputeStats(referenceSource, fixedClock(), silentLogger);

  it("calcule les statistiques et les pays semblables des indicateurs publiables", async () => {
    const collections = [
      makeCollection("NY.GDP.PCAP.PP.CD", [
        ["AAA", 1000],
        ["BBB", 2000],
      ]),
      makeCollection("SP.POP.TOTL", [
        ["AAA", 1e6],
        ["BBB", 2e6],
      ]),
      makeCollection("SP.DYN.LE00.IN", [
        ["AAA", 60],
        ["BBB", 70],
      ]),
    ];

    const computed = await stats.execute(collections);

    const lifeExpectancy = computed.stats.filter((stat) => stat.indicatorId === "SP.DYN.LE00.IN");
    expect(lifeExpectancy.find((stat) => stat.areaCode === "BBB")?.rank).toBe(1);
    expect(computed.similarAreas.get(makeArea("AAA").code)).toEqual(["BBB"]);
  });

  it("ne propose jamais un agrégat comme pays semblable", async () => {
    const collections = [
      makeCollection("NY.GDP.PCAP.PP.CD", [
        ["AAA", 1000],
        ["BBB", 2000],
        ["WLD", 1500],
      ]),
      makeCollection("SP.POP.TOTL", [
        ["AAA", 1e6],
        ["BBB", 2e6],
        ["WLD", 1.5e6],
      ]),
    ];

    const { similarAreas } = await stats.execute(collections);

    expect([...similarAreas.keys()]).not.toContain("WLD");
    expect([...similarAreas.values()].flat()).not.toContain("WLD");
  });

  it("échoue explicitement quand le PIB ou la population n'ont pas été collectés", async () => {
    const collections = [makeCollection("SP.DYN.LE00.IN", [["AAA", 60]])];

    await expect(stats.execute(collections)).rejects.toThrow(MissingSimilarityDataError);
  });
});

describe("IngestObservations et ValidateRun", () => {
  const runId = "run-1" as RunId;

  function makeIngest() {
    return new IngestObservations(
      new InMemoryObservationRepository(),
      referenceSource,
      silentLogger,
    );
  }

  it("écarte les valeurs hors bornes et les zones inconnues, avec un avertissement", async () => {
    const collection = makeCollection("IT.NET.USER.ZS", [
      ["AAA", 50],
      ["BBB", 130],
      ["ZZZ", 40],
    ]);

    const report = await makeIngest().execute(runId, [collection]);

    expect(report.rowsFetched).toBe(1);
    expect(report.warnings).toHaveLength(2);
  });

  it("ignore un indicateur exclu pour couverture insuffisante", async () => {
    const collection = {
      ...makeCollection("IT.NET.USER.ZS", [["AAA", 50]]),
      isPublishable: false,
    };

    const report = await makeIngest().execute(runId, [collection]);

    expect(report.rowsFetched).toBe(0);
    expect(report.warnings[0]).toContain("excluded");
  });

  it("bloque le run quand une valeur déjà publiée est révisée de plus de 50 %", async () => {
    const ingest = makeIngest();
    await ingest.execute(runId, [makeCollection("SP.DYN.LE00.IN", [["AAA", 60]])]);

    const report = await ingest.execute(runId, [makeCollection("SP.DYN.LE00.IN", [["AAA", 100]])]);

    expect(() => new ValidateRun().execute(report)).toThrow(BlockingRevisionError);
  });

  it("tolère une petite révision", async () => {
    const ingest = makeIngest();
    await ingest.execute(runId, [makeCollection("SP.DYN.LE00.IN", [["AAA", 60]])]);

    const report = await ingest.execute(runId, [makeCollection("SP.DYN.LE00.IN", [["AAA", 61]])]);

    expect(report.rowsChanged).toBe(1);
    expect(() => new ValidateRun().execute(report)).not.toThrow();
  });
});

describe("PublishRun et RejectRun", () => {
  async function makeStagedRuns() {
    const runs = new InMemoryRunRepository();
    const first = await runs.start();
    const second = await runs.start();
    await runs.markStaged(first, { rowsFetched: 0, rowsChanged: 0, warnings: [] });
    await runs.markStaged(second, { rowsFetched: 0, rowsChanged: 0, warnings: [] });

    return { runs, first, second };
  }

  it("publie un run et marque l'ancien run en attente comme remplacé", async () => {
    const { runs, first, second } = await makeStagedRuns();

    await new PublishRun(runs, fixedClock()).execute(second);

    expect((await runs.find(second))?.status).toBe("published");
    expect((await runs.find(first))?.status).toBe("superseded");
  });

  it("refuse de publier un run déjà rejeté", async () => {
    const { runs, first } = await makeStagedRuns();
    await new RejectRun(runs).execute(first);

    const publication = new PublishRun(runs, fixedClock()).execute(first);

    await expect(publication).rejects.toThrow(InvalidRunTransitionError);
  });
});

describe("RunWeeklyUpdate", () => {
  const indicators = ["NY.GDP.PCAP.PP.CD", "SP.POP.TOTL", "SP.DYN.LE00.IN"]
    .map(findIndicator)
    .map((indicator) => ({ ...indicator, minCoverage: 2 }));
  const rowsByIndicator = new Map<string, RawObservation[]>([
    ["NY.GDP.PCAP.PP.CD", [makeRow("AAA", "2024", "1000"), makeRow("BBB", "2024", "2000")]],
    ["SP.POP.TOTL", [makeRow("AAA", "2024", "1000000"), makeRow("BBB", "2024", "2000000")]],
    ["SP.DYN.LE00.IN", [makeRow("AAA", "2024", "60"), makeRow("BBB", "2024", "70")]],
  ]);

  function makeUpdate(source: ObservationSource) {
    const runs = new InMemoryRunRepository();
    const stats = new InMemoryStatsRepository();
    const areas = new InMemoryAreaRepository();
    const news = new InMemoryNewsRepository();
    const clock = fixedClock();
    const update = new RunWeeklyUpdate({
      runs,
      syncReference: new SyncReferenceData(
        referenceSource,
        areas,
        new InMemoryIndicatorRepository(),
        silentLogger,
      ),
      collect: new CollectObservations(source, referenceSource, clock, silentLogger),
      ingest: new IngestObservations(
        new InMemoryObservationRepository(),
        referenceSource,
        silentLogger,
      ),
      validate: new ValidateRun(),
      computeStats: new ComputeStats(referenceSource, clock, silentLogger),
      stats,
      detectNews: new DetectNews(
        stats,
        news,
        referenceSource,
        DEFAULT_DETECTORS,
        clock,
        silentLogger,
      ),
      logger: silentLogger,
    });

    return { update, runs, stats, areas, news };
  }

  it("enchaîne les étapes et laisse le run en attente de publication", async () => {
    const source: ObservationSource = {
      fetch: (indicator) => Promise.resolve(rowsByIndicator.get(indicator.id) ?? []),
    };
    const { update, runs, stats, areas } = makeUpdate(source);

    const runId = await update.execute(indicators);

    expect((await runs.find(runId))?.status).toBe("staged");
    expect(areas.areas).toHaveLength(3);
    expect((await stats.findByRun(runId)).length).toBeGreaterThan(0);
  });

  it("ne produit aucune actualité au premier run, puis compare au dernier run publié", async () => {
    let year = "2024";
    let lifeExpectancy = "60";
    const source: ObservationSource = {
      fetch: (indicator) => {
        const rows = rowsByIndicator.get(indicator.id) ?? [];
        if (indicator.id !== "SP.DYN.LE00.IN") return Promise.resolve(rows);

        return Promise.resolve([
          makeRow("AAA", "2020", "58"),
          makeRow("AAA", year, lifeExpectancy),
          makeRow("BBB", "2024", "70"),
        ]);
      },
    };
    const { update, runs, news } = makeUpdate(source);
    const firstRun = await update.execute(indicators);
    await new PublishRun(runs, fixedClock()).execute(firstRun);
    expect(await news.findByRun(firstRun)).toEqual([]);

    year = "2025";
    lifeExpectancy = "62";
    const secondRun = await update.execute(indicators);

    const secondRunNews = await news.findByRun(secondRun);
    expect(secondRunNews.map((item) => [item.type, item.areaCode])).toContainEqual([
      "record",
      "AAA",
    ]);
  });

  it("marque le run en échec et relance l'erreur quand une source tombe", async () => {
    const failing: ObservationSource = { fetch: () => Promise.reject(new Error("API down")) };
    const { update, runs } = makeUpdate(failing);

    await expect(update.execute(indicators)).rejects.toThrow("API down");

    expect([...runs.runs.values()][0]?.status).toBe("failed");
  });
});

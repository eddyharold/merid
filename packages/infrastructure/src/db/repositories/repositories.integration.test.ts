import { INDICATORS, toAreaCode } from "@merid/domain";
import type { Area, IndicatorStat, NewsItem, Observation } from "@merid/domain";
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { createDatabase, runMigrations } from "../client";
import type { DatabaseConnection } from "../client";
import { DrizzleAreaRepository } from "./drizzle-area-repository";
import { DrizzleIndicatorRepository } from "./drizzle-indicator-repository";
import { DrizzleNewsRepository } from "./drizzle-news-repository";
import { DrizzleObservationRepository } from "./drizzle-observation-repository";
import { DrizzleRunRepository } from "./drizzle-run-repository";
import { DrizzleStatsRepository } from "./drizzle-stats-repository";

const databaseUrl = process.env.DATABASE_URL_TEST;
const code = toAreaCode;

function makeArea(areaCode: string, overrides: Partial<Area> = {}): Area {
  return {
    code: code(areaCode),
    iso2: undefined,
    name: areaCode,
    type: "country",
    regionCode: undefined,
    incomeCode: undefined,
    capital: undefined,
    ...overrides,
  };
}

function findIndicator(id: string) {
  const indicator = INDICATORS.find((candidate) => candidate.id === id);
  if (!indicator) throw new Error(`Unknown indicator in test: ${id}`);

  return indicator;
}

describe.skipIf(!databaseUrl)("Dépôts Drizzle (Postgres)", () => {
  let connection: DatabaseConnection;
  const lifeExpectancy = findIndicator("SP.DYN.LE00.IN");

  beforeAll(async () => {
    connection = createDatabase(databaseUrl ?? "");
    await runMigrations(connection.db);
  });

  beforeEach(async () => {
    await connection.db.execute(sql`
      TRUNCATE areas, borders, indicators, source_databases, themes, ingestion_runs,
        observations, observation_revisions, indicator_stats, similar_areas, news_items,
        social_posts CASCADE
    `);
    await new DrizzleAreaRepository(connection.db).saveAll(
      [makeArea("SSF", { type: "region" }), makeArea("AAA"), makeArea("BBB")],
      new Map(),
    );
    await new DrizzleIndicatorRepository(connection.db).saveDefinitions([lifeExpectancy]);
  });

  afterAll(async () => {
    await connection.close();
  });

  describe("DrizzleAreaRepository", () => {
    it("enregistre les zones et les frontières, et les relit à l'identique", async () => {
      const repository = new DrizzleAreaRepository(connection.db);
      const dakar = { latitude: 14.7, longitude: -17.4 };
      const areas = [
        makeArea("SSF", { type: "region" }),
        makeArea("SEN", { iso2: "SN", regionCode: code("SSF"), capital: dakar }),
        makeArea("GMB", { regionCode: code("ZZZ") }),
      ];

      await repository.saveAll(areas, new Map([[code("SEN"), [code("GMB")]]]));

      const saved = await repository.findAll();
      expect(saved.find((area) => area.code === "SEN")).toEqual(areas[1]);
      expect(saved.find((area) => area.code === "GMB")?.regionCode).toBeUndefined();
      expect((await repository.findLandBorders()).get(code("SEN"))).toEqual(["GMB"]);
    });

    it("peut être rejoué sans doublon", async () => {
      const repository = new DrizzleAreaRepository(connection.db);
      const areas = [makeArea("SEN")];

      await repository.saveAll(areas, new Map());
      await repository.saveAll(areas, new Map());

      const saved = await repository.findAll();
      expect(saved.filter((area) => area.code === "SEN")).toHaveLength(1);
    });
  });

  describe("DrizzleObservationRepository", () => {
    const makeObservation = (areaCode: string, year: number, value: number): Observation => ({
      indicatorId: lifeExpectancy.id,
      areaCode: code(areaCode),
      year,
      value,
      status: "A",
    });

    it("insère les nouvelles valeurs, ignore les inchangées et journalise les révisions", async () => {
      const runs = new DrizzleRunRepository(connection.db);
      const repository = new DrizzleObservationRepository(connection.db);
      const firstRun = await runs.start();
      const secondRun = await runs.start();

      const first = await repository.upsertMany(firstRun, lifeExpectancy.id, [
        makeObservation("AAA", 2023, 60),
        makeObservation("BBB", 2023, 70),
      ]);
      const second = await repository.upsertMany(secondRun, lifeExpectancy.id, [
        makeObservation("AAA", 2023, 60),
        makeObservation("BBB", 2023, 71),
        makeObservation("BBB", 2024, 72),
      ]);

      expect(first).toEqual({ inserted: 2, revisions: [] });
      expect(second.inserted).toBe(1);
      expect(second.revisions).toEqual([
        {
          indicatorId: lifeExpectancy.id,
          areaCode: "BBB",
          year: 2023,
          oldValue: 70,
          newValue: 71,
        },
      ]);
    });

    it("garde la valeur révisée et le run qui l'a écrite", async () => {
      const runs = new DrizzleRunRepository(connection.db);
      const repository = new DrizzleObservationRepository(connection.db);
      const firstRun = await runs.start();
      const secondRun = await runs.start();
      await repository.upsertMany(firstRun, lifeExpectancy.id, [makeObservation("AAA", 2023, 60)]);

      await repository.upsertMany(secondRun, lifeExpectancy.id, [makeObservation("AAA", 2023, 61)]);

      const result = await connection.db.execute(
        sql`SELECT value, last_run_id FROM observations WHERE area_code = 'AAA'`,
      );
      expect(result.rows).toEqual([{ value: 61, last_run_id: secondRun }]);
    });
  });

  describe("DrizzleRunRepository", () => {
    it("suit le cycle de vie d'un run et remplace l'ancien run en attente à la publication", async () => {
      const runs = new DrizzleRunRepository(connection.db);
      const first = await runs.start();
      const second = await runs.start();
      const details = { rowsFetched: 10, rowsChanged: 4, warnings: ["x"] };
      await runs.markStaged(first, details);
      await runs.markStaged(second, details);

      await runs.publish(second, new Date("2026-11-24T03:00:00Z"));

      expect((await runs.find(second))?.status).toBe("published");
      expect((await runs.find(first))?.status).toBe("superseded");
      expect(await runs.findLastPublished()).toBe(second);
    });

    it("marque un run en échec avec son erreur", async () => {
      const runs = new DrizzleRunRepository(connection.db);
      const runId = await runs.start();

      await runs.markFailed(runId, "boom");

      expect((await runs.find(runId))?.status).toBe("failed");
      expect(await runs.findLastPublished()).toBeUndefined();
    });
  });

  describe("DrizzleNewsRepository", () => {
    const makeNews = (id: string, score = 0.5): NewsItem => ({
      id,
      type: "record",
      areaCode: code("AAA"),
      regionCode: code("SSF"),
      indicatorId: lifeExpectancy.id,
      year: 2024,
      score,
      params: { value: 61.5 },
      createdAt: new Date("2026-11-24T03:00:00Z"),
    });

    it("enregistre les actualités d'un run et les relit à l'identique", async () => {
      const runs = new DrizzleRunRepository(connection.db);
      const repository = new DrizzleNewsRepository(connection.db);
      const runId = await runs.start();
      const world: NewsItem = {
        ...makeNews("new_data-WLD-SP.DYN.LE00.IN-2024"),
        type: "new_data",
        areaCode: undefined,
        regionCode: undefined,
      };

      await repository.saveMany(runId, [makeNews("record-AAA-SP.DYN.LE00.IN-2024"), world]);

      const saved = await repository.findByRun(runId);
      expect(saved).toHaveLength(2);
      expect(saved).toContainEqual(makeNews("record-AAA-SP.DYN.LE00.IN-2024"));
      expect(saved).toContainEqual(world);
    });

    it("ne connaît comme déjà publiées que les actualités publiées, pas celles en attente", async () => {
      const runs = new DrizzleRunRepository(connection.db);
      const repository = new DrizzleNewsRepository(connection.db);
      const runId = await runs.start();
      await repository.saveMany(runId, [makeNews("record-AAA-SP.DYN.LE00.IN-2024")]);
      await runs.markStaged(runId, { rowsFetched: 0, rowsChanged: 0, warnings: [] });

      const beforePublication = await repository.existingIds(["record-AAA-SP.DYN.LE00.IN-2024"]);
      await runs.publish(runId, new Date("2026-11-24T03:00:00Z"));
      const afterPublication = await repository.existingIds(["record-AAA-SP.DYN.LE00.IN-2024"]);

      expect(beforePublication.size).toBe(0);
      expect(afterPublication.size).toBe(1);
    });

    it("remplace une actualité en attente mais ne touche jamais à une actualité publiée", async () => {
      const runs = new DrizzleRunRepository(connection.db);
      const repository = new DrizzleNewsRepository(connection.db);
      const first = await runs.start();
      const second = await runs.start();
      await repository.saveMany(first, [makeNews("record-AAA-SP.DYN.LE00.IN-2024", 0.1)]);
      await repository.saveMany(second, [makeNews("record-AAA-SP.DYN.LE00.IN-2024", 0.9)]);
      await runs.markStaged(second, { rowsFetched: 0, rowsChanged: 0, warnings: [] });
      await runs.publish(second, new Date("2026-11-24T03:00:00Z"));

      const third = await runs.start();
      await repository.saveMany(third, [makeNews("record-AAA-SP.DYN.LE00.IN-2024", 0.3)]);

      expect((await repository.findByRun(second))[0]?.score).toBeCloseTo(0.9);
      expect(await repository.findByRun(third)).toEqual([]);
    });
  });

  describe("DrizzleStatsRepository", () => {
    it("enregistre et relit les statistiques, en conservant les valeurs absentes", async () => {
      const runs = new DrizzleRunRepository(connection.db);
      const repository = new DrizzleStatsRepository(connection.db);
      const runId = await runs.start();
      const stat: IndicatorStat = {
        indicatorId: lifeExpectancy.id,
        areaCode: code("AAA"),
        latestYear: 2024,
        latestValue: 61.5,
        isStale: false,
        rank: 2,
        rankTotal: 2,
        regionRank: undefined,
        change1y: 0.3,
        change5y: undefined,
        change10y: 4.2,
        changeKind: "percent",
        groupWorld: 73,
        groupRegion: undefined,
        groupIncome: 69,
        groupNeighbors: undefined,
        groupSimilar: 65,
        neighborsBehind: 1,
        neighborsTotal: 2,
        isRecord: true,
      };

      await repository.save(runId, [stat], new Map([[code("AAA"), [code("BBB")]]]));

      expect(await repository.findByRun(runId)).toEqual([stat]);
      expect(await repository.findSimilarAreas(runId)).toEqual(
        new Map([[code("AAA"), [code("BBB")]]]),
      );
    });
  });

  describe("Lectures pour l'instantané", () => {
    it("ne relit que les observations à partir d'une année", async () => {
      const runs = new DrizzleRunRepository(connection.db);
      const repository = new DrizzleObservationRepository(connection.db);
      const runId = await runs.start();
      const makeObservation = (year: number, value: number) => ({
        indicatorId: lifeExpectancy.id,
        areaCode: code("AAA"),
        year,
        value,
        status: null,
      });
      await repository.upsertMany(runId, lifeExpectancy.id, [
        makeObservation(2000, 50),
        makeObservation(2010, 55),
        makeObservation(2020, 60),
      ]);

      const recent = await repository.findSince(2010);

      expect(recent.map((observation) => observation.year).toSorted()).toEqual([2010, 2020]);
    });

    it("compose le fil avec les actualités publiées et celles du run courant seulement", async () => {
      const runs = new DrizzleRunRepository(connection.db);
      const repository = new DrizzleNewsRepository(connection.db);
      const makeNews = (id: string, createdAt: string): NewsItem => ({
        id,
        type: "record",
        areaCode: code("AAA"),
        regionCode: undefined,
        indicatorId: lifeExpectancy.id,
        year: 2024,
        score: 0.5,
        params: { value: 1 },
        createdAt: new Date(createdAt),
      });
      const published = await runs.start();
      await repository.saveMany(published, [makeNews("published-news", "2026-11-17T00:00:00Z")]);
      await runs.markStaged(published, { rowsFetched: 0, rowsChanged: 0, warnings: [] });
      await runs.publish(published, new Date("2026-11-17T03:00:00Z"));
      const abandoned = await runs.start();
      await repository.saveMany(abandoned, [makeNews("abandoned-news", "2026-11-20T00:00:00Z")]);
      const current = await runs.start();
      await repository.saveMany(current, [makeNews("current-news", "2026-11-24T00:00:00Z")]);

      const feed = await repository.findFeed(current, 10);
      const limited = await repository.findFeed(current, 1);

      expect(feed.map((item) => item.id)).toEqual(["current-news", "published-news"]);
      expect(limited.map((item) => item.id)).toEqual(["current-news"]);
    });
  });
});

import type { SimilarAreas, StatsRepository } from "@merid/application";
import { toAreaCode } from "@merid/domain";
import type { AreaCode, ChangeKind, IndicatorId, IndicatorStat, RunId } from "@merid/domain";
import { eq } from "drizzle-orm";

import type { Database } from "../client";
import { indicatorStats, similarAreas } from "../schema";
import { toBatches } from "./batches";

const STATS_BATCH_SIZE = 500;

type StatRow = typeof indicatorStats.$inferSelect;

export class DrizzleStatsRepository implements StatsRepository {
  constructor(private readonly db: Database) {}

  async save(
    runId: RunId,
    stats: ReadonlyArray<IndicatorStat>,
    similar: SimilarAreas,
  ): Promise<void> {
    const similarRows = [...similar].flatMap(([areaCode, similarCodes]) =>
      similarCodes.map((similarCode, index) => ({
        runId,
        areaCode,
        similarCode,
        position: index + 1,
      })),
    );

    await this.db.transaction(async (transaction) => {
      await transaction.delete(indicatorStats).where(eq(indicatorStats.runId, runId));
      await transaction.delete(similarAreas).where(eq(similarAreas.runId, runId));

      for (const batch of toBatches(stats, STATS_BATCH_SIZE)) {
        await transaction.insert(indicatorStats).values(batch.map((stat) => toRow(runId, stat)));
      }
      for (const batch of toBatches(similarRows)) {
        await transaction.insert(similarAreas).values(batch);
      }
    });
  }

  async findByRun(runId: RunId): Promise<IndicatorStat[]> {
    const rows = await this.db.select().from(indicatorStats).where(eq(indicatorStats.runId, runId));

    return rows.map(toStat);
  }

  async findSimilarAreas(runId: RunId): Promise<SimilarAreas> {
    const rows = await this.db
      .select()
      .from(similarAreas)
      .where(eq(similarAreas.runId, runId))
      .orderBy(similarAreas.areaCode, similarAreas.position);
    const grouped = new Map<AreaCode, AreaCode[]>();

    for (const row of rows) {
      const codes = grouped.get(toAreaCode(row.areaCode)) ?? [];
      codes.push(toAreaCode(row.similarCode));
      grouped.set(toAreaCode(row.areaCode), codes);
    }

    return grouped;
  }
}

function toRow(runId: RunId, stat: IndicatorStat) {
  return {
    runId,
    indicatorId: stat.indicatorId,
    areaCode: stat.areaCode,
    latestYear: stat.latestYear,
    latestValue: stat.latestValue,
    isStale: stat.isStale,
    rank: stat.rank ?? null,
    rankTotal: stat.rankTotal ?? null,
    regionRank: stat.regionRank ?? null,
    change1y: stat.change1y ?? null,
    change5y: stat.change5y ?? null,
    change10y: stat.change10y ?? null,
    changeKind: stat.changeKind ?? null,
    groupWorld: stat.groupWorld ?? null,
    groupRegion: stat.groupRegion ?? null,
    groupIncome: stat.groupIncome ?? null,
    groupNeighbors: stat.groupNeighbors ?? null,
    groupSimilar: stat.groupSimilar ?? null,
    neighborsBehind: stat.neighborsBehind ?? null,
    neighborsTotal: stat.neighborsTotal ?? null,
    isRecord: stat.isRecord,
  };
}

function toStat(row: StatRow): IndicatorStat {
  return {
    indicatorId: row.indicatorId as IndicatorId,
    areaCode: toAreaCode(row.areaCode),
    latestYear: row.latestYear ?? 0,
    latestValue: row.latestValue ?? 0,
    isStale: row.isStale,
    rank: row.rank ?? undefined,
    rankTotal: row.rankTotal ?? undefined,
    regionRank: row.regionRank ?? undefined,
    change1y: row.change1y ?? undefined,
    change5y: row.change5y ?? undefined,
    change10y: row.change10y ?? undefined,
    changeKind: (row.changeKind as ChangeKind | null) ?? undefined,
    groupWorld: row.groupWorld ?? undefined,
    groupRegion: row.groupRegion ?? undefined,
    groupIncome: row.groupIncome ?? undefined,
    groupNeighbors: row.groupNeighbors ?? undefined,
    groupSimilar: row.groupSimilar ?? undefined,
    neighborsBehind: row.neighborsBehind ?? undefined,
    neighborsTotal: row.neighborsTotal ?? undefined,
    isRecord: row.isRecord,
  };
}

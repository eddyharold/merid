import type { ObservationRepository, UpsertReport } from "@merid/application";
import { toAreaCode } from "@merid/domain";
import type { IndicatorId, Observation, Revision, RunId } from "@merid/domain";
import { eq, gte, sql } from "drizzle-orm";

import type { Database } from "../client";
import { observationRevisions, observations } from "../schema";
import { toBatches } from "./batches";

const OBSERVATION_BATCH_SIZE = 2_000;

export class DrizzleObservationRepository implements ObservationRepository {
  constructor(private readonly db: Database) {}

  async upsertMany(
    runId: RunId,
    indicatorId: IndicatorId,
    incoming: ReadonlyArray<Observation>,
  ): Promise<UpsertReport> {
    return this.db.transaction(async (transaction) => {
      const existing = await transaction
        .select({
          areaCode: observations.areaCode,
          year: observations.year,
          value: observations.value,
        })
        .from(observations)
        .where(eq(observations.indicatorId, indicatorId));
      const existingValues = new Map(
        existing.map((row) => [keyOf(row.areaCode, row.year), row.value]),
      );

      const { toWrite, revisions } = classify(indicatorId, incoming, existingValues);

      for (const batch of toBatches(revisions, OBSERVATION_BATCH_SIZE)) {
        await transaction
          .insert(observationRevisions)
          .values(batch.map((revision) => ({ ...revision, runId })));
      }
      for (const batch of toBatches(toWrite, OBSERVATION_BATCH_SIZE)) {
        await transaction
          .insert(observations)
          .values(
            batch.map((observation) => ({
              indicatorId,
              areaCode: observation.areaCode,
              year: observation.year,
              value: observation.value,
              obsStatus: observation.status,
              lastRunId: runId,
            })),
          )
          .onConflictDoUpdate({
            target: [observations.indicatorId, observations.areaCode, observations.year],
            set: {
              value: sql`excluded.value`,
              obsStatus: sql`excluded.obs_status`,
              lastRunId: sql`excluded.last_run_id`,
              updatedAt: sql`now()`,
            },
          });
      }

      return { inserted: toWrite.length - revisions.length, revisions };
    });
  }

  async findSince(year: number): Promise<Observation[]> {
    const rows = await this.db
      .select({
        indicatorId: observations.indicatorId,
        areaCode: observations.areaCode,
        year: observations.year,
        value: observations.value,
        status: observations.obsStatus,
      })
      .from(observations)
      .where(gte(observations.year, year));

    return rows.map((row) => ({
      ...row,
      indicatorId: row.indicatorId as IndicatorId,
      areaCode: toAreaCode(row.areaCode),
    }));
  }
}

function keyOf(areaCode: string, year: number): string {
  return `${areaCode}:${year}`;
}

function classify(
  indicatorId: IndicatorId,
  incoming: ReadonlyArray<Observation>,
  existingValues: ReadonlyMap<string, number>,
): { toWrite: Observation[]; revisions: Revision[] } {
  const toWrite: Observation[] = [];
  const revisions: Revision[] = [];

  for (const observation of incoming) {
    const previous = existingValues.get(keyOf(observation.areaCode, observation.year));
    if (previous === observation.value) continue;

    toWrite.push(observation);
    if (previous !== undefined) {
      revisions.push({
        indicatorId,
        areaCode: observation.areaCode,
        year: observation.year,
        oldValue: previous,
        newValue: observation.value,
      });
    }
  }

  return { toWrite, revisions };
}

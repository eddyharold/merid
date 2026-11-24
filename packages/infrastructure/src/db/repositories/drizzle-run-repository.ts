import type { RunDetails, RunRepository } from "@merid/application";
import type { RunId, RunSummary } from "@merid/domain";
import { and, desc, eq, ne, sql } from "drizzle-orm";

import type { Database } from "../client";
import { ingestionRuns, newsItems } from "../schema";

export class DrizzleRunRepository implements RunRepository {
  constructor(private readonly db: Database) {}

  async start(): Promise<RunId> {
    const [row] = await this.db
      .insert(ingestionRuns)
      .values({})
      .returning({ id: ingestionRuns.id });
    if (!row) throw new Error("Run insertion returned no row");

    return row.id as RunId;
  }

  async find(runId: RunId): Promise<RunSummary | undefined> {
    const [row] = await this.db
      .select({ id: ingestionRuns.id, status: ingestionRuns.status })
      .from(ingestionRuns)
      .where(eq(ingestionRuns.id, runId));

    return row ? { id: row.id as RunId, status: row.status } : undefined;
  }

  async findLastPublished(): Promise<RunId | undefined> {
    const [row] = await this.db
      .select({ id: ingestionRuns.id })
      .from(ingestionRuns)
      .where(eq(ingestionRuns.status, "published"))
      .orderBy(desc(ingestionRuns.publishedAt))
      .limit(1);

    return row ? (row.id as RunId) : undefined;
  }

  async markStaged(runId: RunId, details: RunDetails): Promise<void> {
    await this.db
      .update(ingestionRuns)
      .set({
        status: "staged",
        finishedAt: sql`now()`,
        rowsFetched: details.rowsFetched,
        rowsChanged: details.rowsChanged,
        warnings: [...details.warnings],
      })
      .where(eq(ingestionRuns.id, runId));
  }

  async markFailed(runId: RunId, error: string): Promise<void> {
    await this.db
      .update(ingestionRuns)
      .set({ status: "failed", finishedAt: sql`now()`, error })
      .where(eq(ingestionRuns.id, runId));
  }

  async publish(runId: RunId, publishedAt: Date): Promise<void> {
    await this.db.transaction(async (transaction) => {
      await transaction
        .update(ingestionRuns)
        .set({ status: "superseded" })
        .where(and(eq(ingestionRuns.status, "staged"), ne(ingestionRuns.id, runId)));
      await transaction
        .update(ingestionRuns)
        .set({ status: "published", publishedAt })
        .where(eq(ingestionRuns.id, runId));
      await transaction
        .update(newsItems)
        .set({ status: "published", publishedAt })
        .where(and(eq(newsItems.runId, runId), eq(newsItems.status, "staged")));
    });
  }

  async reject(runId: RunId): Promise<void> {
    await this.db
      .update(ingestionRuns)
      .set({ status: "rejected" })
      .where(eq(ingestionRuns.id, runId));
  }
}

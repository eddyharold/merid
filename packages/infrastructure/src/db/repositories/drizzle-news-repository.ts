import type { NewsRepository } from "@merid/application";
import { toAreaCode } from "@merid/domain";
import type { IndicatorId, NewsItem, RunId } from "@merid/domain";
import { and, desc, eq, inArray, or, sql } from "drizzle-orm";

import type { Database } from "../client";
import { newsItems } from "../schema";
import { toBatches } from "./batches";

type NewsRow = typeof newsItems.$inferSelect;

export class DrizzleNewsRepository implements NewsRepository {
  constructor(private readonly db: Database) {}

  async existingIds(ids: ReadonlyArray<string>): Promise<ReadonlySet<string>> {
    const found = new Set<string>();

    for (const batch of toBatches(ids)) {
      const rows = await this.db
        .select({ id: newsItems.id })
        .from(newsItems)
        .where(
          and(inArray(newsItems.id, batch), inArray(newsItems.status, ["published", "hidden"])),
        );
      for (const row of rows) found.add(row.id);
    }

    return found;
  }

  async saveMany(runId: RunId, items: ReadonlyArray<NewsItem>): Promise<void> {
    for (const batch of toBatches(items)) {
      await this.db
        .insert(newsItems)
        .values(batch.map((item) => toRow(runId, item)))
        .onConflictDoUpdate({
          target: newsItems.id,
          set: {
            score: sql`excluded.score`,
            params: sql`excluded.params`,
            runId: sql`excluded.run_id`,
            updatedAt: sql`now()`,
          },
          setWhere: eq(newsItems.status, "staged"),
        });
    }
  }

  async findByRun(runId: RunId): Promise<NewsItem[]> {
    const rows = await this.db.select().from(newsItems).where(eq(newsItems.runId, runId));

    return rows.map(toNewsItem);
  }

  async findFeed(runId: RunId, limit: number): Promise<NewsItem[]> {
    const rows = await this.db
      .select()
      .from(newsItems)
      .where(
        or(
          eq(newsItems.status, "published"),
          and(eq(newsItems.status, "staged"), eq(newsItems.runId, runId)),
        ),
      )
      .orderBy(desc(newsItems.createdAt), desc(newsItems.score), newsItems.id)
      .limit(limit);

    return rows.map(toNewsItem);
  }
}

function toRow(runId: RunId, item: NewsItem) {
  return {
    id: item.id,
    type: item.type,
    areaCode: item.areaCode ?? null,
    indicatorId: item.indicatorId,
    year: item.year,
    score: item.score,
    params: { ...item.params },
    runId,
    status: "staged" as const,
    regionCode: item.regionCode ?? null,
    createdAt: item.createdAt,
  };
}

function toNewsItem(row: NewsRow): NewsItem {
  return {
    id: row.id,
    type: row.type,
    areaCode: row.areaCode ? toAreaCode(row.areaCode) : undefined,
    regionCode: row.regionCode ? toAreaCode(row.regionCode) : undefined,
    indicatorId: row.indicatorId as IndicatorId,
    year: row.year,
    score: row.score,
    params: row.params,
    createdAt: row.createdAt,
  };
}

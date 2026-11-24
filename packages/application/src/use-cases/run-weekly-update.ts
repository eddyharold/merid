import type { Indicator, RunId } from "@merid/domain";

import type { Logger, RunRepository, StatsRepository } from "../ports";
import type { CollectObservations } from "./collect-observations";
import type { ComputeStats } from "./compute-stats";
import type { DetectNews } from "./detect-news";
import type { IngestObservations } from "./ingest-observations";
import type { SyncReferenceData } from "./sync-reference-data";
import type { ValidateRun } from "./validate-run";

export type RunWeeklyUpdateDependencies = {
  runs: RunRepository;
  syncReference: SyncReferenceData;
  collect: CollectObservations;
  ingest: IngestObservations;
  validate: ValidateRun;
  computeStats: ComputeStats;
  stats: StatsRepository;
  detectNews: DetectNews;
  logger: Logger;
};

export class RunWeeklyUpdate {
  constructor(private readonly dependencies: RunWeeklyUpdateDependencies) {}

  async execute(indicators: ReadonlyArray<Indicator>): Promise<RunId> {
    const { runs, logger } = this.dependencies;
    const runId = await runs.start();

    try {
      await this.runSteps(runId, indicators);

      return runId;
    } catch (error) {
      logger.error("Run failed", { runId, error: String(error) });
      await runs.markFailed(runId, String(error));

      throw error;
    }
  }

  private async runSteps(runId: RunId, indicators: ReadonlyArray<Indicator>): Promise<void> {
    const {
      runs,
      syncReference,
      collect,
      ingest,
      validate,
      computeStats,
      stats,
      detectNews,
      logger,
    } = this.dependencies;

    await syncReference.execute(indicators);

    const collections = await collect.execute(indicators);
    const report = await ingest.execute(runId, collections);
    const warnings = validate.execute(report);

    const computed = await computeStats.execute(collections);
    await stats.save(runId, computed.stats, computed.similarAreas);

    const previousRunId = await runs.findLastPublished();
    if (previousRunId) await detectNews.execute({ runId, previousRunId, indicators });
    else logger.info("First run: no previous published run to compare with, no news");

    await runs.markStaged(runId, {
      rowsFetched: report.rowsFetched,
      rowsChanged: report.rowsChanged,
      warnings,
    });
  }
}

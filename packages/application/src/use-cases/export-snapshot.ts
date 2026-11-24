import { NEWS_RULES } from "@merid/domain";
import type { Indicator, RunId } from "@merid/domain";

import { RunNotFoundError } from "../errors";
import type {
  AreaRepository,
  Clock,
  Logger,
  NewsRepository,
  ObservationRepository,
  RunRepository,
  StatsRepository,
} from "../ports";
import { SERIES_YEARS, buildSnapshot } from "../snapshot/build-snapshot";
import type { SnapshotWriter } from "../snapshot/types";

export type ExportSnapshotDependencies = {
  runs: RunRepository;
  areas: AreaRepository;
  observations: ObservationRepository;
  stats: StatsRepository;
  news: NewsRepository;
  writer: SnapshotWriter;
  clock: Clock;
  logger: Logger;
};

export class ExportSnapshot {
  constructor(private readonly dependencies: ExportSnapshotDependencies) {}

  async execute(runId: RunId, indicators: ReadonlyArray<Indicator>): Promise<number> {
    const { runs, areas, observations, stats, news, writer, clock, logger } = this.dependencies;

    if (!(await runs.find(runId))) throw new RunNotFoundError(runId);

    const generatedAt = clock.now();
    const currentYear = generatedAt.getUTCFullYear();
    const [allAreas, landBorders, runStats, similarAreas, allObservations, feed] =
      await Promise.all([
        areas.findAll(),
        areas.findLandBorders(),
        stats.findByRun(runId),
        stats.findSimilarAreas(runId),
        observations.findSince(currentYear - SERIES_YEARS + 1),
        news.findFeed(runId, NEWS_RULES.feedSize),
      ]);

    const files = buildSnapshot({
      runId,
      generatedAt,
      currentYear,
      indicators,
      areas: allAreas,
      landBorders,
      stats: runStats,
      similarAreas,
      observations: allObservations,
      news: feed,
    });
    await writer.write(files);
    logger.info("Snapshot exported", { runId, files: files.length });

    return files.length;
  }
}

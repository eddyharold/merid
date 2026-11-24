import { NEWS_RULES, capPerArea, interleaveByRegion, newsId } from "@merid/domain";
import type {
  AreaCode,
  DetectionContext,
  Indicator,
  IndicatorStat,
  NewsDetector,
  NewsItem,
  RunId,
} from "@merid/domain";

import type { Clock, Logger, NewsRepository, ReferenceDataSource, StatsRepository } from "../ports";

export type DetectNewsInput = {
  runId: RunId;
  previousRunId: RunId;
  indicators: ReadonlyArray<Indicator>;
};

export class DetectNews {
  constructor(
    private readonly stats: StatsRepository,
    private readonly news: NewsRepository,
    private readonly reference: ReferenceDataSource,
    private readonly detectors: ReadonlyArray<NewsDetector>,
    private readonly clock: Clock,
    private readonly logger: Logger,
  ) {}

  async execute({ runId, previousRunId, indicators }: DetectNewsInput): Promise<NewsItem[]> {
    const [current, previous, { areas, landBorders }] = await Promise.all([
      this.stats.findByRun(runId),
      this.stats.findByRun(previousRunId),
      this.reference.load(),
    ]);
    const currentByIndicator = groupByIndicator(current);
    const previousByIndicator = groupByIndicator(previous);
    const areasByCode = new Map(areas.map((area) => [area.code, area]));

    const candidates = indicators.flatMap((indicator) => {
      const context: DetectionContext = {
        indicator,
        previous: previousByIndicator.get(indicator.id) ?? new Map(),
        current: currentByIndicator.get(indicator.id) ?? new Map(),
        areas: areasByCode,
        landBorders,
      };

      return this.detectors.flatMap((detector) => detector.detect(context));
    });

    const selected = interleaveByRegion(capPerArea(candidates, NEWS_RULES.maxPerAreaPerRun));
    const alreadyPublished = await this.news.existingIds(selected.map(newsId));
    const items = selected
      .filter((candidate) => !alreadyPublished.has(newsId(candidate)))
      .map((candidate) => ({ ...candidate, id: newsId(candidate), createdAt: this.clock.now() }));

    await this.news.saveMany(runId, items);
    this.logger.info("News detected", { candidates: candidates.length, kept: items.length });

    return items;
  }
}

function groupByIndicator(
  stats: ReadonlyArray<IndicatorStat>,
): Map<string, Map<AreaCode, IndicatorStat>> {
  const grouped = new Map<string, Map<AreaCode, IndicatorStat>>();

  for (const stat of stats) {
    const byArea = grouped.get(stat.indicatorId) ?? new Map<AreaCode, IndicatorStat>();
    byArea.set(stat.areaCode, stat);
    grouped.set(stat.indicatorId, byArea);
  }

  return grouped;
}

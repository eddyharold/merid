import { toAreaCode } from "@merid/domain";
import type {
  Area,
  AreaCode,
  IndicatorId,
  IndicatorStat,
  LandBorders,
  NewsItem,
  Observation,
  Revision,
  RunId,
  RunSummary,
} from "@merid/domain";

import type {
  AreaRepository,
  Clock,
  IndicatorRepository,
  Logger,
  NewsRepository,
  ObservationRepository,
  ReferenceData,
  ReferenceDataSource,
  RunDetails,
  RunRepository,
  SimilarAreas,
  StatsRepository,
  UpsertReport,
} from "../ports";

export const silentLogger: Logger = { info: () => {}, warn: () => {}, error: () => {} };

export function fixedClock(isoDate = "2026-11-24T00:00:00Z"): Clock {
  return { now: () => new Date(isoDate) };
}

export function makeArea(code: string, type: Area["type"] = "country"): Area {
  return {
    code: toAreaCode(code),
    iso2: undefined,
    name: code,
    type,
    regionCode: undefined,
    incomeCode: undefined,
    capital: undefined,
  };
}

export class InMemoryReferenceData implements ReferenceDataSource {
  constructor(private readonly data: ReferenceData = { areas: [], landBorders: new Map() }) {}

  load(): Promise<ReferenceData> {
    return Promise.resolve(this.data);
  }
}

type StoredRun = RunSummary & { details?: RunDetails; error?: string };

export class InMemoryRunRepository implements RunRepository {
  readonly runs = new Map<string, StoredRun>();
  private counter = 0;

  start(): Promise<RunId> {
    this.counter += 1;
    const id = `run-${this.counter}` as RunId;
    this.runs.set(id, { id, status: "running" });

    return Promise.resolve(id);
  }

  find(runId: RunId): Promise<RunSummary | undefined> {
    return Promise.resolve(this.runs.get(runId));
  }

  findLastPublished(): Promise<RunId | undefined> {
    const published = [...this.runs.values()].filter((run) => run.status === "published");

    return Promise.resolve(published.at(-1)?.id);
  }

  markStaged(runId: RunId, details: RunDetails): Promise<void> {
    this.update(runId, { status: "staged", details });

    return Promise.resolve();
  }

  markFailed(runId: RunId, error: string): Promise<void> {
    this.update(runId, { status: "failed", error });

    return Promise.resolve();
  }

  publish(runId: RunId): Promise<void> {
    for (const run of this.runs.values()) {
      if (run.status === "staged" && run.id !== runId) run.status = "superseded";
    }
    this.update(runId, { status: "published" });

    return Promise.resolve();
  }

  reject(runId: RunId): Promise<void> {
    this.update(runId, { status: "rejected" });

    return Promise.resolve();
  }

  private update(runId: RunId, changes: Partial<StoredRun>): void {
    const run = this.runs.get(runId);
    if (run) Object.assign(run, changes);
  }
}

export class InMemoryAreaRepository implements AreaRepository {
  areas: Area[] = [];
  landBorders: LandBorders = new Map();

  saveAll(areas: ReadonlyArray<Area>, landBorders: LandBorders): Promise<void> {
    this.areas = [...areas];
    this.landBorders = landBorders;

    return Promise.resolve();
  }

  findAll(): Promise<Area[]> {
    return Promise.resolve(this.areas);
  }

  findLandBorders(): Promise<LandBorders> {
    return Promise.resolve(this.landBorders);
  }
}

export class InMemoryIndicatorRepository implements IndicatorRepository {
  savedIds: string[] = [];

  saveDefinitions(indicators: ReadonlyArray<{ id: IndicatorId }>): Promise<void> {
    this.savedIds = indicators.map((indicator) => indicator.id);

    return Promise.resolve();
  }
}

export class InMemoryObservationRepository implements ObservationRepository {
  private readonly values = new Map<string, number>();

  findSince(year: number): Promise<Observation[]> {
    const observations = [...this.values].flatMap(([key, value]) => {
      const [indicatorId, areaCode, period] = key.split(":");
      const observationYear = Number(period);
      if (!indicatorId || !areaCode || observationYear < year) return [];

      return [
        {
          indicatorId: indicatorId as IndicatorId,
          areaCode: toAreaCode(areaCode),
          year: observationYear,
          value,
          status: null,
        },
      ];
    });

    return Promise.resolve(observations);
  }

  upsertMany(
    _runId: RunId,
    indicatorId: IndicatorId,
    observations: ReadonlyArray<Observation>,
  ): Promise<UpsertReport> {
    const revisions: Revision[] = [];
    let inserted = 0;

    for (const observation of observations) {
      const key = `${indicatorId}:${observation.areaCode}:${observation.year}`;
      const previous = this.values.get(key);

      if (previous === undefined) inserted += 1;
      else if (previous !== observation.value) {
        revisions.push({
          indicatorId,
          areaCode: observation.areaCode,
          year: observation.year,
          oldValue: previous,
          newValue: observation.value,
        });
      }
      this.values.set(key, observation.value);
    }

    return Promise.resolve({ inserted, revisions });
  }
}

export class InMemoryStatsRepository implements StatsRepository {
  readonly saved = new Map<string, IndicatorStat[]>();
  savedSimilarAreas: SimilarAreas = new Map<AreaCode, ReadonlyArray<AreaCode>>();

  save(
    runId: RunId,
    stats: ReadonlyArray<IndicatorStat>,
    similarAreas: SimilarAreas,
  ): Promise<void> {
    this.saved.set(runId, [...stats]);
    this.savedSimilarAreas = similarAreas;

    return Promise.resolve();
  }

  findByRun(runId: RunId): Promise<IndicatorStat[]> {
    return Promise.resolve(this.saved.get(runId) ?? []);
  }

  findSimilarAreas(): Promise<SimilarAreas> {
    return Promise.resolve(this.savedSimilarAreas);
  }
}

export class InMemoryNewsRepository implements NewsRepository {
  readonly items = new Map<string, { item: NewsItem; runId: RunId; isPublished: boolean }>();

  existingIds(ids: ReadonlyArray<string>): Promise<ReadonlySet<string>> {
    const published = ids.filter((id) => this.items.get(id)?.isPublished === true);

    return Promise.resolve(new Set(published));
  }

  saveMany(runId: RunId, items: ReadonlyArray<NewsItem>): Promise<void> {
    for (const item of items) this.items.set(item.id, { item, runId, isPublished: false });

    return Promise.resolve();
  }

  findByRun(runId: RunId): Promise<NewsItem[]> {
    const items = [...this.items.values()].filter((entry) => entry.runId === runId);

    return Promise.resolve(items.map((entry) => entry.item));
  }

  findFeed(runId: RunId, limit: number): Promise<NewsItem[]> {
    const feed = [...this.items.values()]
      .filter((entry) => entry.isPublished || entry.runId === runId)
      .map((entry) => entry.item)
      .toSorted((left, right) => right.createdAt.getTime() - left.createdAt.getTime())
      .slice(0, limit);

    return Promise.resolve(feed);
  }

  markPublished(id: string): void {
    const entry = this.items.get(id);
    if (entry) entry.isPublished = true;
  }
}

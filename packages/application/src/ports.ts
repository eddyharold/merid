import type {
  Area,
  Indicator,
  IndicatorId,
  IndicatorStat,
  LandBorders,
  NewsItem,
  Observation,
  RawObservation,
  Revision,
  RunId,
  RunSummary,
} from "@merid/domain";
import type { AreaCode } from "@merid/domain";

import type {
  AreasFile,
  CountryFile,
  IndicatorFile,
  MetaFile,
  NewsIndexFile,
} from "./snapshot/types";

export interface ObservationSource {
  fetch(indicator: Indicator): Promise<RawObservation[]>;
}

export interface IndicatorCatalog {
  listIds(databaseId: string): Promise<ReadonlySet<string>>;
}

export interface CountrySource {
  fetchAreas(): Promise<Area[]>;
}

export interface BordersSource {
  fetchBorders(): Promise<LandBorders>;
}

export type ReferenceData = {
  areas: ReadonlyArray<Area>;
  landBorders: LandBorders;
};

export interface ReferenceDataSource {
  load(): Promise<ReferenceData>;
}

export type SimilarAreas = ReadonlyMap<AreaCode, ReadonlyArray<AreaCode>>;

export type RunDetails = {
  rowsFetched: number;
  rowsChanged: number;
  warnings: ReadonlyArray<string>;
};

export interface RunRepository {
  start(): Promise<RunId>;
  find(runId: RunId): Promise<RunSummary | undefined>;
  findLastPublished(): Promise<RunId | undefined>;
  markStaged(runId: RunId, details: RunDetails): Promise<void>;
  markFailed(runId: RunId, error: string): Promise<void>;
  publish(runId: RunId, publishedAt: Date): Promise<void>;
  reject(runId: RunId): Promise<void>;
}

export interface AreaRepository {
  saveAll(areas: ReadonlyArray<Area>, landBorders: LandBorders): Promise<void>;
  findAll(): Promise<Area[]>;
  findLandBorders(): Promise<LandBorders>;
}

export interface IndicatorRepository {
  saveDefinitions(indicators: ReadonlyArray<Indicator>): Promise<void>;
}

export type UpsertReport = {
  inserted: number;
  revisions: ReadonlyArray<Revision>;
};

export interface ObservationRepository {
  upsertMany(
    runId: RunId,
    indicatorId: IndicatorId,
    observations: ReadonlyArray<Observation>,
  ): Promise<UpsertReport>;
  findSince(year: number): Promise<Observation[]>;
}

export interface StatsRepository {
  save(
    runId: RunId,
    stats: ReadonlyArray<IndicatorStat>,
    similarAreas: SimilarAreas,
  ): Promise<void>;
  findByRun(runId: RunId): Promise<IndicatorStat[]>;
  findSimilarAreas(runId: RunId): Promise<SimilarAreas>;
}

export interface Clock {
  now(): Date;
}

export interface Logger {
  info(message: string, context?: object): void;
  warn(message: string, context?: object): void;
  error(message: string, context?: object): void;
}

export interface NewsRepository {
  existingIds(ids: ReadonlyArray<string>): Promise<ReadonlySet<string>>;
  saveMany(runId: RunId, items: ReadonlyArray<NewsItem>): Promise<void>;
  findByRun(runId: RunId): Promise<NewsItem[]>;
  findFeed(runId: RunId, limit: number): Promise<NewsItem[]>;
}

export interface SnapshotReader {
  meta(): Promise<MetaFile>;
  areas(): Promise<AreasFile>;
  country(areaCode: AreaCode): Promise<CountryFile | undefined>;
  indicator(indicatorId: IndicatorId): Promise<IndicatorFile | undefined>;
  news(): Promise<NewsIndexFile>;
}

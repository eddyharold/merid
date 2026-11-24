import type {
  AreaCode,
  AreaType,
  ChangeKind,
  Direction,
  IndicatorId,
  NewsType,
  RunId,
  ThemeId,
  Unit,
} from "@merid/domain";

export const SNAPSHOT_SCHEMA_VERSION = 1;

export type SnapshotFile = {
  path: string;
  content: string;
};

export interface SnapshotWriter {
  write(files: ReadonlyArray<SnapshotFile>): Promise<void>;
}

export type SnapshotIndicator = {
  id: IndicatorId;
  themeId: ThemeId;
  direction: Direction;
  unit: Unit;
  decimals: number;
  thresholds: ReadonlyArray<number>;
  databaseId: string;
};

export type MetaFile = {
  schemaVersion: number;
  runId: RunId;
  generatedAt: string;
  indicators: ReadonlyArray<SnapshotIndicator>;
  sources: ReadonlyArray<{ id: string; name: string; license: string; url: string }>;
};

export type SnapshotArea = {
  code: AreaCode;
  iso2?: string | undefined;
  name: string;
  type: AreaType;
  regionCode?: AreaCode | undefined;
  incomeCode?: AreaCode | undefined;
  neighbors?: ReadonlyArray<AreaCode> | undefined;
  similar?: ReadonlyArray<AreaCode> | undefined;
};

export type AreasFile = ReadonlyArray<SnapshotArea>;

export type CountryIndicatorEntry = {
  year: number;
  value: number;
  isStale: boolean;
  rank?: number | undefined;
  rankTotal?: number | undefined;
  regionRank?: number | undefined;
  change1y?: number | undefined;
  change5y?: number | undefined;
  change10y?: number | undefined;
  changeKind?: ChangeKind | undefined;
  groups: {
    world?: number | undefined;
    region?: number | undefined;
    income?: number | undefined;
    neighbors?: number | undefined;
    similar?: number | undefined;
  };
  neighborsBehind?: number | undefined;
  neighborsTotal?: number | undefined;
  isRecord: boolean;
  series: ReadonlyArray<readonly [year: number, value: number]>;
};

export type CountryFile = {
  areaCode: AreaCode;
  indicators: Readonly<Record<string, CountryIndicatorEntry>>;
};

export type IndicatorRankingEntry = {
  areaCode: AreaCode;
  year: number;
  value: number;
  isStale: boolean;
  rank?: number | undefined;
};

export type IndicatorFile = {
  indicatorId: IndicatorId;
  entries: ReadonlyArray<IndicatorRankingEntry>;
};

export type SnapshotNewsItem = {
  id: string;
  type: NewsType;
  areaCode?: AreaCode | undefined;
  regionCode?: AreaCode | undefined;
  indicatorId: IndicatorId;
  year: number;
  score: number;
  params: Readonly<Record<string, string | number>>;
  createdAt: string;
};

export type NewsIndexFile = ReadonlyArray<SnapshotNewsItem>;

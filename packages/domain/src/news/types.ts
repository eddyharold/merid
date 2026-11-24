import type { Area } from "../area";
import type { Indicator } from "../indicator";
import type { LandBorders } from "../neighbors";
import type { AreaCode, IndicatorId } from "../shared/brand";
import type { IndicatorStat } from "../stats";

export const NEWS_TYPES = [
  "new_data",
  "rank_change",
  "milestone",
  "record",
  "neighbor_overtake",
  "regional_lead",
  "revision",
] as const;
export type NewsType = (typeof NEWS_TYPES)[number];

export type NewsParams = Readonly<Record<string, string | number>>;

export type NewsCandidate = {
  type: NewsType;
  areaCode: AreaCode | undefined;
  regionCode: AreaCode | undefined;
  indicatorId: IndicatorId;
  year: number;
  score: number;
  params: NewsParams;
};

export type NewsItem = NewsCandidate & {
  id: string;
  createdAt: Date;
};

export type DetectionContext = {
  indicator: Indicator;
  previous: ReadonlyMap<AreaCode, IndicatorStat>;
  current: ReadonlyMap<AreaCode, IndicatorStat>;
  areas: ReadonlyMap<AreaCode, Area>;
  landBorders: LandBorders;
};

export interface NewsDetector {
  readonly type: NewsType;
  detect(context: DetectionContext): NewsCandidate[];
}

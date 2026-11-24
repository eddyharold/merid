import type { Area } from "../area";
import type { AreaCode } from "../shared/brand";
import type { IndicatorStat } from "../stats";
import type { DetectionContext } from "./types";

export type StatPair = {
  areaCode: AreaCode;
  area: Area | undefined;
  previous: IndicatorStat;
  current: IndicatorStat;
};

export function pairStats(context: DetectionContext): StatPair[] {
  return [...context.current].flatMap(([areaCode, current]) => {
    const previous = context.previous.get(areaCode);

    return previous ? [{ areaCode, area: context.areas.get(areaCode), previous, current }] : [];
  });
}

export function hasNewYear({ previous, current }: StatPair): boolean {
  return current.latestYear > previous.latestYear;
}

export function isRankable(stat: IndicatorStat): boolean {
  return !stat.isStale && stat.rank !== undefined && stat.rankTotal !== undefined;
}

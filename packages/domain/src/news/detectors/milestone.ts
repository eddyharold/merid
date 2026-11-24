import type { Indicator } from "../../indicator";
import type { IndicatorStat } from "../../stats";
import { hasNewYear, isRankable, pairStats } from "../helpers";
import { NEWS_BASE_SCORES, NEWS_RULES } from "../rules";
import type { NewsCandidate, NewsDetector, NewsParams } from "../types";

export const milestoneDetector: NewsDetector = {
  type: "milestone",
  detect(context) {
    const { indicator } = context;
    if (indicator.direction === "neutral") return [];

    return pairStats(context).flatMap((pair) => {
      if (!hasNewYear(pair)) return [];

      const params =
        findCrossedThreshold(indicator, pair.previous, pair.current) ??
        findTopEntry(pair.previous, pair.current);
      if (!params) return [];

      const candidate: NewsCandidate = {
        type: "milestone",
        areaCode: pair.areaCode,
        regionCode: pair.area?.regionCode,
        indicatorId: indicator.id,
        year: pair.current.latestYear,
        score: NEWS_BASE_SCORES.milestone * indicator.weight,
        params,
      };

      return [candidate];
    });
  },
};

function findCrossedThreshold(
  indicator: Indicator,
  previous: IndicatorStat,
  current: IndicatorStat,
): NewsParams | undefined {
  const crossed = indicator.thresholds.filter((threshold) =>
    indicator.direction === "higher_better"
      ? previous.latestValue < threshold && current.latestValue >= threshold
      : previous.latestValue > threshold && current.latestValue <= threshold,
  );
  if (crossed.length === 0) return undefined;

  const reached =
    indicator.direction === "higher_better" ? Math.max(...crossed) : Math.min(...crossed);

  return { kind: "threshold", threshold: reached };
}

function findTopEntry(previous: IndicatorStat, current: IndicatorStat): NewsParams | undefined {
  if (!isRankable(previous) || !isRankable(current)) return undefined;

  const entered = NEWS_RULES.topThresholds.filter(
    (top) => (previous.rank ?? 0) > top && (current.rank ?? 0) <= top,
  );
  if (entered.length === 0) return undefined;

  return {
    kind: "top",
    top: Math.min(...entered),
    rank: current.rank ?? 0,
    total: current.rankTotal ?? 0,
  };
}

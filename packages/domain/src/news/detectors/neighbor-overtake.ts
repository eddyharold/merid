import { isBetter } from "../../ranking";
import type { AreaCode } from "../../shared/brand";
import { hasNewYear, pairStats } from "../helpers";
import type { StatPair } from "../helpers";
import { NEWS_BASE_SCORES } from "../rules";
import type { DetectionContext, NewsCandidate, NewsDetector } from "../types";

export const neighborOvertakeDetector: NewsDetector = {
  type: "neighbor_overtake",
  detect(context) {
    const { indicator } = context;
    if (indicator.direction === "neutral") return [];

    return pairStats(context).flatMap((pair) => {
      if (!hasNewYear(pair) || pair.current.isStale) return [];

      const neighborCode = findBestOvertakenNeighbor(pair, context);
      if (!neighborCode) return [];

      const candidate: NewsCandidate = {
        type: "neighbor_overtake",
        areaCode: pair.areaCode,
        regionCode: pair.area?.regionCode,
        indicatorId: indicator.id,
        year: pair.current.latestYear,
        score: NEWS_BASE_SCORES.neighbor_overtake * indicator.weight,
        params: { neighborCode },
      };

      return [candidate];
    });
  },
};

function findBestOvertakenNeighbor(
  pair: StatPair,
  context: DetectionContext,
): AreaCode | undefined {
  const { direction } = context.indicator;
  const overtaken = (context.landBorders.get(pair.areaCode) ?? []).flatMap((neighborCode) => {
    const previous = context.previous.get(neighborCode);
    const current = context.current.get(neighborCode);
    if (!previous || !current || current.isStale) return [];

    const wasBehind = isBetter(previous.latestValue, pair.previous.latestValue, direction);
    const isAhead = isBetter(pair.current.latestValue, current.latestValue, direction);

    return wasBehind && isAhead ? [{ neighborCode, value: current.latestValue }] : [];
  });

  return overtaken.sort((left, right) => (isBetter(left.value, right.value, direction) ? -1 : 1))[0]
    ?.neighborCode;
}

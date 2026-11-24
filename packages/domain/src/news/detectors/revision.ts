import { hasNewYear, pairStats } from "../helpers";
import { NEWS_BASE_SCORES, NEWS_RULES } from "../rules";
import type { NewsCandidate, NewsDetector } from "../types";

export const revisionDetector: NewsDetector = {
  type: "revision",
  detect(context) {
    return pairStats(context).flatMap((pair) => {
      const { previous, current } = pair;
      const isSameYear = current.latestYear === previous.latestYear && !hasNewYear(pair);
      if (!isSameYear || !isSignificant(previous.latestValue, current.latestValue)) return [];

      const candidate: NewsCandidate = {
        type: "revision",
        areaCode: pair.areaCode,
        regionCode: pair.area?.regionCode,
        indicatorId: context.indicator.id,
        year: current.latestYear,
        score: NEWS_BASE_SCORES.revision * context.indicator.weight,
        params: { oldValue: previous.latestValue, newValue: current.latestValue },
      };

      return [candidate];
    });
  },
};

function isSignificant(oldValue: number, newValue: number): boolean {
  const reference = Math.max(Math.abs(oldValue), Math.abs(newValue));
  if (reference === 0) return false;

  return Math.abs(newValue - oldValue) / reference > NEWS_RULES.minRevisionRatio;
}

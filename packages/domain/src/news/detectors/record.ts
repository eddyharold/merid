import { hasNewYear, pairStats } from "../helpers";
import { NEWS_BASE_SCORES } from "../rules";
import type { NewsCandidate, NewsDetector } from "../types";

export const recordDetector: NewsDetector = {
  type: "record",
  detect(context) {
    if (context.indicator.direction === "neutral") return [];

    return pairStats(context).flatMap((pair) => {
      if (!hasNewYear(pair) || !pair.current.isRecord) return [];

      const candidate: NewsCandidate = {
        type: "record",
        areaCode: pair.areaCode,
        regionCode: pair.area?.regionCode,
        indicatorId: context.indicator.id,
        year: pair.current.latestYear,
        score: NEWS_BASE_SCORES.record * context.indicator.weight,
        params: { value: pair.current.latestValue },
      };

      return [candidate];
    });
  },
};

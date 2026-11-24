import { hasNewYear, pairStats } from "../helpers";
import { NEWS_BASE_SCORES } from "../rules";
import type { NewsCandidate, NewsDetector } from "../types";

export const regionalLeadDetector: NewsDetector = {
  type: "regional_lead",
  detect(context) {
    if (context.indicator.direction === "neutral") return [];

    return pairStats(context).flatMap((pair) => {
      const { previous, current, area } = pair;
      const takesLead = current.regionRank === 1 && previous.regionRank !== 1;
      if (!hasNewYear(pair) || !takesLead || current.isStale || !area?.regionCode) return [];

      const candidate: NewsCandidate = {
        type: "regional_lead",
        areaCode: pair.areaCode,
        regionCode: area.regionCode,
        indicatorId: context.indicator.id,
        year: current.latestYear,
        score: NEWS_BASE_SCORES.regional_lead * context.indicator.weight,
        params: { regionCode: area.regionCode },
      };

      return [candidate];
    });
  },
};

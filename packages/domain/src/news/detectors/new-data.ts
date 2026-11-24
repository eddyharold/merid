import { hasNewYear, pairStats } from "../helpers";
import { NEWS_BASE_SCORES, NEWS_RULES } from "../rules";
import type { NewsCandidate, NewsDetector } from "../types";

export const newDataDetector: NewsDetector = {
  type: "new_data",
  detect(context) {
    const updated = pairStats(context).filter(hasNewYear);
    if (updated.length < NEWS_RULES.minNewDataCountries) return [];

    const year = Math.max(...updated.map(({ current }) => current.latestYear));
    const candidate: NewsCandidate = {
      type: "new_data",
      areaCode: undefined,
      regionCode: undefined,
      indicatorId: context.indicator.id,
      year,
      score: NEWS_BASE_SCORES.new_data * context.indicator.weight,
      params: { countries: updated.length },
    };

    return [candidate];
  },
};

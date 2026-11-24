import { hasNewYear, isRankable, pairStats } from "../helpers";
import { NEWS_RULES, RANK_CHANGE_SCORE } from "../rules";
import type { NewsCandidate, NewsDetector } from "../types";

export const rankChangeDetector: NewsDetector = {
  type: "rank_change",
  detect(context) {
    return pairStats(context).flatMap((pair) => {
      const { previous, current } = pair;
      if (!hasNewYear(pair) || !isRankable(previous) || !isRankable(current)) return [];

      const places = (previous.rank ?? 0) - (current.rank ?? 0);
      if (Math.abs(places) < NEWS_RULES.minRankChange) return [];

      const candidate: NewsCandidate = {
        type: "rank_change",
        areaCode: pair.areaCode,
        regionCode: pair.area?.regionCode,
        indicatorId: context.indicator.id,
        year: current.latestYear,
        score: scoreRankChange(Math.abs(places)) * context.indicator.weight,
        params: {
          direction: places > 0 ? "up" : "down",
          places: Math.abs(places),
          rank: current.rank ?? 0,
          total: current.rankTotal ?? 0,
        },
      };

      return [candidate];
    });
  },
};

function scoreRankChange(places: number): number {
  const magnitude = Math.min(places / RANK_CHANGE_SCORE.fullScorePlaces, 1);

  return RANK_CHANGE_SCORE.base + RANK_CHANGE_SCORE.range * magnitude;
}

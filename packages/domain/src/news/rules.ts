import type { NewsType } from "./types";

export const NEWS_RULES = {
  minRankChange: 5,
  topThresholds: [10, 20, 50],
  minNewDataCountries: 5,
  maxPerAreaPerRun: 3,
  feedSize: 200,
  minRevisionRatio: 0.001,
} as const;

export const RANK_CHANGE_SCORE = {
  base: 0.3,
  range: 0.5,
  fullScorePlaces: 30,
} as const;

export const NEWS_BASE_SCORES: Readonly<Record<Exclude<NewsType, "rank_change">, number>> = {
  record: 0.7,
  milestone: 0.6,
  regional_lead: 0.5,
  neighbor_overtake: 0.4,
  new_data: 0.3,
  revision: 0.2,
};

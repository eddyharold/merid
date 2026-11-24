import type { Direction } from "./indicator";
import type { AreaCode } from "./shared/brand";

export type RankEntry = {
  areaCode: AreaCode;
  value: number;
};

export type Rank = {
  rank: number;
  total: number;
};

export function isBetter(candidate: number, reference: number, direction: Direction): boolean {
  if (direction === "lower_better") return candidate < reference;

  return candidate > reference;
}

export function computeRanks(
  entries: ReadonlyArray<RankEntry>,
  direction: Direction,
): Map<AreaCode, Rank> {
  const sorted = [...entries].sort((left, right) =>
    direction === "lower_better" ? left.value - right.value : right.value - left.value,
  );
  const ranks = new Map<AreaCode, Rank>();

  let currentRank = 0;
  let previousValue: number | undefined;
  sorted.forEach((entry, index) => {
    if (entry.value !== previousValue) currentRank = index + 1;
    previousValue = entry.value;

    ranks.set(entry.areaCode, { rank: currentRank, total: sorted.length });
  });

  return ranks;
}

import type { AreaCode } from "../shared/brand";
import type { NewsCandidate } from "./types";

const WORLD_KEY = "WLD";

export function newsId(candidate: NewsCandidate): string {
  return `${candidate.type}-${candidate.areaCode ?? WORLD_KEY}-${candidate.indicatorId}-${candidate.year}`;
}

export function capPerArea<T extends Pick<NewsCandidate, "areaCode" | "score">>(
  items: ReadonlyArray<T>,
  maxPerArea: number,
): T[] {
  const countByArea = new Map<AreaCode, number>();

  return [...items]
    .sort((left, right) => right.score - left.score)
    .filter((item) => {
      if (!item.areaCode) return true;

      const count = countByArea.get(item.areaCode) ?? 0;
      if (count >= maxPerArea) return false;

      countByArea.set(item.areaCode, count + 1);

      return true;
    });
}

export function interleaveByRegion<T extends Pick<NewsCandidate, "regionCode" | "score">>(
  items: ReadonlyArray<T>,
): T[] {
  const queues = new Map<string, T[]>();
  for (const item of [...items].sort((left, right) => right.score - left.score)) {
    const key = item.regionCode ?? WORLD_KEY;
    queues.set(key, [...(queues.get(key) ?? []), item]);
  }

  const interleaved: T[] = [];
  while ([...queues.values()].some((queue) => queue.length > 0)) {
    for (const queue of queues.values()) {
      const next = queue.shift();
      if (next) interleaved.push(next);
    }
  }

  return interleaved;
}

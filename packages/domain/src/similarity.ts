import type { LandBorders } from "./neighbors";
import type { AreaCode } from "./shared/brand";
import { mean, standardDeviation } from "./statistics";

export const SIMILAR_AREAS_COUNT = 5;
export const GDP_PER_CAPITA_INDICATOR_ID = "NY.GDP.PCAP.PP.CD";
export const POPULATION_INDICATOR_ID = "SP.POP.TOTL";

export type SimilarityProfile = {
  areaCode: AreaCode;
  gdpPerCapita: number;
  population: number;
};

type StandardizedProfile = {
  areaCode: AreaCode;
  coordinates: readonly [number, number];
};

export function computeSimilar(
  profiles: ReadonlyArray<SimilarityProfile>,
  landBorders: LandBorders,
  count: number = SIMILAR_AREAS_COUNT,
): Map<AreaCode, ReadonlyArray<AreaCode>> {
  const standardized = standardize(profiles);
  const similarByArea = new Map<AreaCode, ReadonlyArray<AreaCode>>();

  for (const profile of standardized) {
    const neighbors = new Set(landBorders.get(profile.areaCode) ?? []);

    const closest = standardized
      .filter((other) => other.areaCode !== profile.areaCode && !neighbors.has(other.areaCode))
      .map((other) => ({ code: other.areaCode, distance: computeDistance(profile, other) }))
      .sort((left, right) => left.distance - right.distance || left.code.localeCompare(right.code))
      .slice(0, count)
      .map((candidate) => candidate.code);

    similarByArea.set(profile.areaCode, closest);
  }

  return similarByArea;
}

function standardize(profiles: ReadonlyArray<SimilarityProfile>): StandardizedProfile[] {
  const valid = profiles.filter((profile) => profile.gdpPerCapita > 0 && profile.population > 0);
  const logGdp = valid.map((profile) => Math.log(profile.gdpPerCapita));
  const logPopulation = valid.map((profile) => Math.log(profile.population));

  const gdpScale = { average: mean(logGdp), deviation: standardDeviation(logGdp) };
  const populationScale = {
    average: mean(logPopulation),
    deviation: standardDeviation(logPopulation),
  };

  return valid.map((profile, index) => ({
    areaCode: profile.areaCode,
    coordinates: [
      scale(logGdp[index] ?? 0, gdpScale),
      scale(logPopulation[index] ?? 0, populationScale),
    ],
  }));
}

function scale(
  value: number,
  { average, deviation }: { average: number; deviation: number },
): number {
  return deviation === 0 ? 0 : (value - average) / deviation;
}

function computeDistance(left: StandardizedProfile, right: StandardizedProfile): number {
  return Math.hypot(
    left.coordinates[0] - right.coordinates[0],
    left.coordinates[1] - right.coordinates[1],
  );
}

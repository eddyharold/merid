import type { Observation } from "./observation";
import type { AreaCode } from "./shared/brand";

export const COVERAGE_WINDOW_YEARS = 10;

export type CoverageInput = {
  observations: ReadonlyArray<Observation>;
  countryCodes: ReadonlySet<AreaCode>;
  currentYear: number;
};

export function computeCoverage({
  observations,
  countryCodes,
  currentYear,
}: CoverageInput): number {
  const firstYear = currentYear - COVERAGE_WINDOW_YEARS;
  const coveredCodes = new Set<AreaCode>();

  for (const observation of observations) {
    if (observation.year < firstYear) continue;
    if (!countryCodes.has(observation.areaCode)) continue;

    coveredCodes.add(observation.areaCode);
  }

  return coveredCodes.size;
}

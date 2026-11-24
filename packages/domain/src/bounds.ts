import type { Indicator } from "./indicator";
import type { Observation } from "./observation";

const BOUNDS_TOLERANCE = 0.001;

export type BoundsCheck = {
  valid: Observation[];
  outOfRange: Observation[];
};

export function checkBounds(
  observations: ReadonlyArray<Observation>,
  indicator: Indicator,
): BoundsCheck {
  const { range } = indicator;
  if (!range) return { valid: [...observations], outOfRange: [] };

  const valid: Observation[] = [];
  const outOfRange: Observation[] = [];
  for (const observation of observations) {
    const isInRange =
      observation.value >= range.min - BOUNDS_TOLERANCE &&
      observation.value <= range.max + BOUNDS_TOLERANCE;

    (isInRange ? valid : outOfRange).push(observation);
  }

  return { valid, outOfRange };
}

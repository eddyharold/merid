import type { AreaCode, IndicatorId } from "./shared/brand";

export const LARGE_REVISION_RATIO = 0.5;

export type Revision = {
  indicatorId: IndicatorId;
  areaCode: AreaCode;
  year: number;
  oldValue: number;
  newValue: number;
};

export function isLargeRevision(revision: Revision): boolean {
  if (revision.oldValue === 0) return revision.newValue !== 0;

  const ratio = Math.abs(revision.newValue - revision.oldValue) / Math.abs(revision.oldValue);

  return ratio > LARGE_REVISION_RATIO;
}

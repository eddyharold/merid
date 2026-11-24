import type { NewsDetector } from "../types";
import { milestoneDetector } from "./milestone";
import { neighborOvertakeDetector } from "./neighbor-overtake";
import { newDataDetector } from "./new-data";
import { rankChangeDetector } from "./rank-change";
import { recordDetector } from "./record";
import { regionalLeadDetector } from "./regional-lead";
import { revisionDetector } from "./revision";

export const DEFAULT_DETECTORS: ReadonlyArray<NewsDetector> = [
  newDataDetector,
  rankChangeDetector,
  revisionDetector,
  milestoneDetector,
  recordDetector,
  neighborOvertakeDetector,
  regionalLeadDetector,
];

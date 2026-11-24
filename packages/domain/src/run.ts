import { InvalidRunIdError } from "./shared/errors";
import type { RunId } from "./shared/brand";

export const RUN_STATUSES = [
  "running",
  "staged",
  "published",
  "rejected",
  "superseded",
  "failed",
] as const;
export type RunStatus = (typeof RUN_STATUSES)[number];

const ALLOWED_TRANSITIONS: Readonly<Record<RunStatus, ReadonlyArray<RunStatus>>> = {
  running: ["staged", "failed"],
  staged: ["published", "rejected", "superseded"],
  published: [],
  rejected: [],
  superseded: [],
  failed: [],
};

export type RunSummary = {
  id: RunId;
  status: RunStatus;
};

export function canTransition(from: RunStatus, to: RunStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

const RUN_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function toRunId(value: string): RunId {
  if (!RUN_ID_PATTERN.test(value)) throw new InvalidRunIdError(value);

  return value as RunId;
}

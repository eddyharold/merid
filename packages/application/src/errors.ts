import type { Revision, RunId, RunStatus } from "@merid/domain";

export class MissingSimilarityDataError extends Error {
  override readonly name = "MissingSimilarityDataError";

  constructor(indicatorId: string) {
    super(`Similar areas need the "${indicatorId}" indicator, but it was not collected`);
  }
}

export class SourceUnavailableError extends Error {
  override readonly name = "SourceUnavailableError";

  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
  }
}

export class BlockingRevisionError extends Error {
  override readonly name = "BlockingRevisionError";

  constructor(readonly revisions: ReadonlyArray<Revision>) {
    const sample = revisions
      .slice(0, 3)
      .map((revision) => `${revision.indicatorId}/${revision.areaCode}/${revision.year}`)
      .join(", ");

    super(`${revisions.length} published values were revised by more than 50% (e.g. ${sample})`);
  }
}

export class RunNotFoundError extends Error {
  override readonly name = "RunNotFoundError";

  constructor(runId: RunId) {
    super(`Run not found: ${runId}`);
  }
}

export class InvalidRunTransitionError extends Error {
  override readonly name = "InvalidRunTransitionError";

  constructor(runId: RunId, from: RunStatus, to: RunStatus) {
    super(`Run ${runId} cannot go from "${from}" to "${to}"`);
  }
}

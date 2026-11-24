import { canTransition } from "@merid/domain";
import type { RunId, RunStatus } from "@merid/domain";

import { InvalidRunTransitionError, RunNotFoundError } from "../errors";
import type { Clock, RunRepository } from "../ports";

export class PublishRun {
  constructor(
    private readonly runs: RunRepository,
    private readonly clock: Clock,
  ) {}

  async execute(runId: RunId): Promise<void> {
    await assertTransition(this.runs, runId, "published");

    await this.runs.publish(runId, this.clock.now());
  }
}

export class RejectRun {
  constructor(private readonly runs: RunRepository) {}

  async execute(runId: RunId): Promise<void> {
    await assertTransition(this.runs, runId, "rejected");

    await this.runs.reject(runId);
  }
}

async function assertTransition(runs: RunRepository, runId: RunId, to: RunStatus): Promise<void> {
  const run = await runs.find(runId);
  if (!run) throw new RunNotFoundError(runId);
  if (!canTransition(run.status, to)) throw new InvalidRunTransitionError(runId, run.status, to);
}

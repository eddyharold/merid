import { checkBounds } from "@merid/domain";
import type { AreaCode, Observation, Revision, RunId } from "@merid/domain";

import type { Logger, ObservationRepository, ReferenceDataSource } from "../ports";
import type { IndicatorCollection } from "./collect-observations";

export type IngestReport = {
  rowsFetched: number;
  rowsChanged: number;
  revisions: ReadonlyArray<Revision>;
  warnings: ReadonlyArray<string>;
};

export class IngestObservations {
  constructor(
    private readonly observations: ObservationRepository,
    private readonly reference: ReferenceDataSource,
    private readonly logger: Logger,
  ) {}

  async execute(
    runId: RunId,
    collections: ReadonlyArray<IndicatorCollection>,
  ): Promise<IngestReport> {
    const { areas } = await this.reference.load();
    const knownCodes = new Set<AreaCode>(areas.map((area) => area.code));

    const warnings: string[] = [];
    const revisions: Revision[] = [];
    let rowsFetched = 0;
    let rowsChanged = 0;

    for (const { indicator, observations, isPublishable } of collections) {
      if (!isPublishable) {
        warnings.push(`${indicator.id}: excluded (coverage below ${indicator.minCoverage})`);
        continue;
      }

      const { valid, outOfRange } = checkBounds(observations, indicator);
      const known = valid.filter((observation) => knownCodes.has(observation.areaCode));
      warnings.push(...describeDropped(indicator.id, outOfRange, valid.length - known.length));

      const report = await this.observations.upsertMany(runId, indicator.id, known);

      rowsFetched += known.length;
      rowsChanged += report.inserted + report.revisions.length;
      revisions.push(...report.revisions);
      this.logger.info("Observations ingested", {
        indicatorId: indicator.id,
        inserted: report.inserted,
        revised: report.revisions.length,
      });
    }

    return { rowsFetched, rowsChanged, revisions, warnings };
  }
}

function describeDropped(
  indicatorId: string,
  outOfRange: ReadonlyArray<Observation>,
  unknownAreas: number,
): string[] {
  const warnings: string[] = [];
  if (outOfRange.length > 0)
    warnings.push(`${indicatorId}: ${outOfRange.length} out-of-range values dropped`);
  if (unknownAreas > 0)
    warnings.push(`${indicatorId}: ${unknownAreas} rows for unknown areas dropped`);

  return warnings;
}

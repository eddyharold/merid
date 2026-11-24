import type { Indicator } from "@merid/domain";

import type { IndicatorCatalog, Logger } from "../ports";

export type VerifyIndicatorsReport = {
  missing: ReadonlyArray<Indicator>;
};

export class VerifyIndicators {
  constructor(
    private readonly catalog: IndicatorCatalog,
    private readonly logger: Logger,
  ) {}

  async execute(indicators: ReadonlyArray<Indicator>): Promise<VerifyIndicatorsReport> {
    const databaseIds = [...new Set(indicators.map((indicator) => indicator.databaseId))];
    const idsByDatabase = await this.listIdsByDatabase(databaseIds);

    const missing = indicators.filter(
      (indicator) => !idsByDatabase.get(indicator.databaseId)?.has(indicator.data360Id),
    );
    for (const indicator of missing) {
      this.logger.warn("Indicator code not found in Data360", { indicatorId: indicator.id });
    }

    return { missing };
  }

  private async listIdsByDatabase(
    databaseIds: ReadonlyArray<string>,
  ): Promise<Map<string, ReadonlySet<string>>> {
    const entries = await Promise.all(
      databaseIds.map(
        async (databaseId) => [databaseId, await this.catalog.listIds(databaseId)] as const,
      ),
    );

    return new Map(entries);
  }
}

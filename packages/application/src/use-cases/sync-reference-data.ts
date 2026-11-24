import type { AreaCode, Indicator } from "@merid/domain";

import type { AreaRepository, IndicatorRepository, Logger, ReferenceDataSource } from "../ports";

export class SyncReferenceData {
  constructor(
    private readonly source: ReferenceDataSource,
    private readonly areas: AreaRepository,
    private readonly indicators: IndicatorRepository,
    private readonly logger: Logger,
  ) {}

  async execute(indicators: ReadonlyArray<Indicator>): Promise<void> {
    const { areas, landBorders } = await this.source.load();

    const knownCodes = new Set<AreaCode>(areas.map((area) => area.code));
    const knownBorders = new Map<AreaCode, ReadonlyArray<AreaCode>>();
    for (const [code, neighbors] of landBorders) {
      if (knownCodes.has(code))
        knownBorders.set(
          code,
          neighbors.filter((n) => knownCodes.has(n)),
        );
    }

    await this.areas.saveAll(areas, knownBorders);
    await this.indicators.saveDefinitions(indicators);

    this.logger.info("Reference data synchronized", {
      areas: areas.length,
      indicators: indicators.length,
    });
  }
}

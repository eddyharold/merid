import { cleanRows, computeCoverage } from "@merid/domain";
import type { AreaCode, Indicator, Observation } from "@merid/domain";

import type { Clock, Logger, ObservationSource, ReferenceDataSource } from "../ports";

export type IndicatorCollection = {
  indicator: Indicator;
  observations: ReadonlyArray<Observation>;
  coverage: number;
  isPublishable: boolean;
};

export class CollectObservations {
  constructor(
    private readonly source: ObservationSource,
    private readonly reference: ReferenceDataSource,
    private readonly clock: Clock,
    private readonly logger: Logger,
  ) {}

  async execute(indicators: ReadonlyArray<Indicator>): Promise<IndicatorCollection[]> {
    const countryCodes = await this.loadCountryCodes();
    const currentYear = this.clock.now().getUTCFullYear();

    const collections: IndicatorCollection[] = [];
    for (const indicator of indicators) {
      collections.push(await this.collectOne(indicator, countryCodes, currentYear));
    }

    return collections;
  }

  private async loadCountryCodes(): Promise<ReadonlySet<AreaCode>> {
    const { areas } = await this.reference.load();
    const countries = areas.filter((area) => area.type === "country");

    return new Set(countries.map((country) => country.code));
  }

  private async collectOne(
    indicator: Indicator,
    countryCodes: ReadonlySet<AreaCode>,
    currentYear: number,
  ): Promise<IndicatorCollection> {
    const rawRows = await this.source.fetch(indicator);
    const observations = cleanRows(rawRows, indicator);

    const coverage = computeCoverage({ observations, countryCodes, currentYear });
    const isPublishable = coverage >= indicator.minCoverage;
    if (!isPublishable) {
      this.logger.warn("Indicator excluded: insufficient coverage", {
        indicatorId: indicator.id,
        coverage,
        minCoverage: indicator.minCoverage,
      });
    }

    return { indicator, observations, coverage, isPublishable };
  }
}

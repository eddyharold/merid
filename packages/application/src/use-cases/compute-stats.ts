import {
  GDP_PER_CAPITA_INDICATOR_ID,
  POPULATION_INDICATOR_ID,
  computeIndicatorStats,
  computeSimilar,
  findLatestValue,
  groupByArea,
} from "@merid/domain";
import type { AreaCode, IndicatorStat, Observation, SimilarityProfile } from "@merid/domain";

import { MissingSimilarityDataError } from "../errors";
import type { Clock, Logger, ReferenceDataSource, SimilarAreas } from "../ports";
import type { IndicatorCollection } from "./collect-observations";

export type ComputedStats = {
  stats: IndicatorStat[];
  similarAreas: SimilarAreas;
};

export class ComputeStats {
  constructor(
    private readonly reference: ReferenceDataSource,
    private readonly clock: Clock,
    private readonly logger: Logger,
  ) {}

  async execute(collections: ReadonlyArray<IndicatorCollection>): Promise<ComputedStats> {
    const { areas, landBorders } = await this.reference.load();
    const currentYear = this.clock.now().getUTCFullYear();

    const countryCodes = new Set(
      areas.filter((area) => area.type === "country").map((area) => area.code),
    );
    const profiles = this.buildProfiles(collections, countryCodes, currentYear);
    const similarAreas = computeSimilar(profiles, landBorders);

    const stats = collections
      .filter((collection) => collection.isPublishable)
      .flatMap((collection) => {
        this.logger.info("Computing stats", { indicatorId: collection.indicator.id });

        return computeIndicatorStats({
          indicator: collection.indicator,
          observations: collection.observations,
          areas,
          landBorders,
          similarAreas,
          currentYear,
        });
      });

    return { stats, similarAreas };
  }

  private buildProfiles(
    collections: ReadonlyArray<IndicatorCollection>,
    countryCodes: ReadonlySet<AreaCode>,
    currentYear: number,
  ): SimilarityProfile[] {
    const gdpByArea = this.collectRecentValues(
      collections,
      GDP_PER_CAPITA_INDICATOR_ID,
      currentYear,
    );
    const populationByArea = this.collectRecentValues(
      collections,
      POPULATION_INDICATOR_ID,
      currentYear,
    );

    return [...gdpByArea].flatMap(([areaCode, gdpPerCapita]) => {
      const population = populationByArea.get(areaCode);
      const isCountry = countryCodes.has(areaCode);

      return population === undefined || !isCountry ? [] : [{ areaCode, gdpPerCapita, population }];
    });
  }

  private collectRecentValues(
    collections: ReadonlyArray<IndicatorCollection>,
    indicatorId: string,
    currentYear: number,
  ): Map<AreaCode, number> {
    const collection = collections.find((candidate) => candidate.indicator.id === indicatorId);
    if (!collection) throw new MissingSimilarityDataError(indicatorId);

    return recentValuesByArea(collection.observations, currentYear);
  }
}

function recentValuesByArea(
  observations: ReadonlyArray<Observation>,
  currentYear: number,
): Map<AreaCode, number> {
  const values = new Map<AreaCode, number>();

  for (const [areaCode, series] of groupByArea(observations)) {
    const latest = findLatestValue(series, currentYear);
    if (latest && !latest.isStale) values.set(areaCode, latest.value);
  }

  return values;
}

import {
  GDP_PER_CAPITA_INDICATOR_ID,
  POPULATION_INDICATOR_ID,
  STALE_AFTER_YEARS,
  computeIndicatorStats,
  computeSimilar,
  findLatestValue,
  groupByArea,
} from "@merid/domain";
import type { AreaCode, IndicatorStat, Observation, SimilarityProfile } from "@merid/domain";

import { MissingSimilarityDataError } from "../errors";
import type { BordersSource, Clock, CountrySource, Logger } from "../ports";
import type { IndicatorCollection } from "./collect-observations";

export class ComputeStats {
  constructor(
    private readonly countries: CountrySource,
    private readonly borders: BordersSource,
    private readonly clock: Clock,
    private readonly logger: Logger,
  ) {}

  async execute(collections: ReadonlyArray<IndicatorCollection>): Promise<IndicatorStat[]> {
    const [areas, landBorders] = await Promise.all([
      this.countries.fetchAreas(),
      this.borders.fetchBorders(),
    ]);
    const currentYear = this.clock.now().getUTCFullYear();

    const profiles = this.buildProfiles(collections, currentYear);
    const similarAreas = computeSimilar(profiles, landBorders);

    return collections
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
  }

  private buildProfiles(
    collections: ReadonlyArray<IndicatorCollection>,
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

      return population === undefined ? [] : [{ areaCode, gdpPerCapita, population }];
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
    if (latest && currentYear - latest.year <= STALE_AFTER_YEARS)
      values.set(areaCode, latest.value);
  }

  return values;
}

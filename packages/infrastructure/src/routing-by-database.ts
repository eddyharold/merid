import type { IndicatorCatalog, ObservationSource } from "@merid/application";
import type { Indicator, RawObservation } from "@merid/domain";

export class RoutingObservationSource implements ObservationSource {
  constructor(private readonly sources: ReadonlyMap<string, ObservationSource>) {}

  fetch(indicator: Indicator): Promise<RawObservation[]> {
    const source = this.sources.get(indicator.databaseId);
    if (source === undefined) {
      throw new Error(`No observation source registered for database ${indicator.databaseId}`);
    }

    return source.fetch(indicator);
  }
}

export class RoutingIndicatorCatalog implements IndicatorCatalog {
  constructor(private readonly catalogs: ReadonlyMap<string, IndicatorCatalog>) {}

  listIds(databaseId: string): Promise<ReadonlySet<string>> {
    const catalog = this.catalogs.get(databaseId);
    if (catalog === undefined) {
      throw new Error(`No indicator catalog registered for database ${databaseId}`);
    }

    return catalog.listIds(databaseId);
  }
}

import type { Area, Indicator, LandBorders, RawObservation } from "@merid/domain";

export interface ObservationSource {
  fetch(indicator: Indicator): Promise<RawObservation[]>;
}

export interface IndicatorCatalog {
  listIds(databaseId: string): Promise<ReadonlySet<string>>;
}

export interface CountrySource {
  fetchAreas(): Promise<Area[]>;
}

export interface Clock {
  now(): Date;
}

export interface Logger {
  info(message: string, context?: object): void;
  warn(message: string, context?: object): void;
  error(message: string, context?: object): void;
}

export interface BordersSource {
  fetchBorders(): Promise<LandBorders>;
}

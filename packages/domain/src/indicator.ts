import type { IndicatorId } from "./shared/brand";

export const DIRECTIONS = ["higher_better", "lower_better", "neutral"] as const;
export type Direction = (typeof DIRECTIONS)[number];

export const UNITS = [
  "percent",
  "usd_ppp",
  "usd",
  "count",
  "years",
  "per_100",
  "per_1000",
  "index",
  "ugm3",
  "tonnes_per_capita",
] as const;
export type Unit = (typeof UNITS)[number];

export const THEME_IDS = [
  "population",
  "income",
  "cost_of_living",
  "employment",
  "health",
  "education",
  "digital",
  "energy",
  "environment",
  "money",
] as const;
export type ThemeId = (typeof THEME_IDS)[number];

export type ValueRange = {
  min: number;
  max: number;
};

export type Indicator = {
  id: IndicatorId;
  data360Id: string;
  databaseId: string;
  themeId: ThemeId;
  direction: Direction;
  unit: Unit;
  decimals: number;
  weight: number;
  thresholds: ReadonlyArray<number>;
  minCoverage: number;
  range: ValueRange | undefined;
  ageCode: string;
  sexCode: string;
  urbanisationCode: string;
  isActive: boolean;
};

export const TOTAL_CODE = "_T";

export function toData360Id(databaseId: string, id: string): string {
  return `${databaseId}_${id.replaceAll(".", "_")}`;
}

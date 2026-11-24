import type { AreaCode, Iso3 } from "./shared/brand";
import { InvalidAreaCodeError, InvalidIso3Error } from "./shared/errors";

export const AREA_TYPES = [
  "country",
  "region",
  "income_group",
  "world",
  "other_aggregate",
] as const;
export type AreaType = (typeof AREA_TYPES)[number];

export type Coordinates = {
  latitude: number;
  longitude: number;
};

export type Area = {
  code: AreaCode;
  iso2: string | undefined;
  name: string;
  type: AreaType;
  regionCode: AreaCode | undefined;
  incomeCode: AreaCode | undefined;
  capital: Coordinates | undefined;
};

const AREA_CODE_PATTERN = /^[A-Z0-9_]{2,}$/;
const ISO3_PATTERN = /^[A-Z]{3}$/;

export function isAreaCode(value: string): value is AreaCode {
  return AREA_CODE_PATTERN.test(value);
}

export function toAreaCode(value: string): AreaCode {
  if (!isAreaCode(value)) throw new InvalidAreaCodeError(value);

  return value;
}

export function toIso3(value: string): Iso3 {
  if (!ISO3_PATTERN.test(value)) throw new InvalidIso3Error(value);

  return value as Iso3;
}

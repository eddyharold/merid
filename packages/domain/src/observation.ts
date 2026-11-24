import { isAreaCode } from "./area";
import { TOTAL_CODE } from "./indicator";
import type { Indicator } from "./indicator";
import type { AreaCode, IndicatorId } from "./shared/brand";

export type RawObservation = {
  areaCode: string;
  period: string;
  value: string | null;
  status: string | null;
  sex: string | undefined;
  age: string | undefined;
  urbanisation: string | undefined;
  breakdowns: ReadonlyArray<string | undefined>;
};

export type Observation = {
  indicatorId: IndicatorId;
  areaCode: AreaCode;
  year: number;
  value: number;
  status: string | null;
};

const NOT_APPLICABLE_CODE = "_Z";
const YEAR_LENGTH = 4;

export function cleanRows(
  rows: ReadonlyArray<RawObservation>,
  indicator: Indicator,
): Observation[] {
  return rows
    .filter(hasValue)
    .filter((row) => isTotalRow(row, indicator))
    .filter((row) => isAreaCode(row.areaCode))
    .map((row) => toObservation(row, indicator))
    .filter(
      (observation) => Number.isFinite(observation.value) && Number.isFinite(observation.year),
    );
}

function hasValue(row: RawObservation): boolean {
  return row.value !== null && row.value.trim() !== "";
}

function isTotalRow(row: RawObservation, indicator: Indicator): boolean {
  return (
    matchesDimension(row.sex, indicator.sexCode) &&
    matchesDimension(row.urbanisation, indicator.urbanisationCode) &&
    matchesDimension(row.age, indicator.ageCode) &&
    row.breakdowns.every((breakdown) => matchesDimension(breakdown, TOTAL_CODE))
  );
}

function matchesDimension(value: string | undefined, expectedCode: string): boolean {
  if (value === undefined) return true;
  if (value === expectedCode) return true;

  return expectedCode === TOTAL_CODE && value === NOT_APPLICABLE_CODE;
}

function toObservation(row: RawObservation, indicator: Indicator): Observation {
  return {
    indicatorId: indicator.id,
    areaCode: row.areaCode as AreaCode,
    year: Number(row.period.slice(0, YEAR_LENGTH)),
    value: Number(row.value),
    status: row.status,
  };
}

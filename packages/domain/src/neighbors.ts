import type { Area, Coordinates } from "./area";
import type { AreaCode } from "./shared/brand";

export const NEAREST_CAPITALS_COUNT = 5;

const EARTH_RADIUS_KM = 6371;
const DEGREES_TO_RADIANS = Math.PI / 180;

export type LandBorders = ReadonlyMap<AreaCode, ReadonlyArray<AreaCode>>;

export type NeighborsInput = {
  area: Area;
  landBorders: LandBorders;
  countries: ReadonlyArray<Area>;
  hasValue: (code: AreaCode) => boolean;
};

export function computeDistanceKm(from: Coordinates, to: Coordinates): number {
  const fromLatitude = from.latitude * DEGREES_TO_RADIANS;
  const toLatitude = to.latitude * DEGREES_TO_RADIANS;
  const deltaLatitude = toLatitude - fromLatitude;
  const deltaLongitude = (to.longitude - from.longitude) * DEGREES_TO_RADIANS;

  const haversine =
    Math.sin(deltaLatitude / 2) ** 2 +
    Math.cos(fromLatitude) * Math.cos(toLatitude) * Math.sin(deltaLongitude / 2) ** 2;

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(haversine));
}

export function resolveNeighbors({
  area,
  landBorders,
  countries,
  hasValue,
}: NeighborsInput): ReadonlyArray<AreaCode> {
  const bordering = (landBorders.get(area.code) ?? []).filter(hasValue);
  if (bordering.length > 0) return bordering;

  return findNearestCapitals(area, countries, hasValue);
}

function findNearestCapitals(
  area: Area,
  countries: ReadonlyArray<Area>,
  hasValue: (code: AreaCode) => boolean,
): ReadonlyArray<AreaCode> {
  const origin = area.capital;
  if (!origin) return [];

  return countries
    .filter((country) => country.code !== area.code && hasValue(country.code))
    .flatMap((country) =>
      country.capital
        ? [{ code: country.code, distanceKm: computeDistanceKm(origin, country.capital) }]
        : [],
    )
    .sort(
      (left, right) => left.distanceKm - right.distanceKm || left.code.localeCompare(right.code),
    )
    .slice(0, NEAREST_CAPITALS_COUNT)
    .map((nearest) => nearest.code);
}

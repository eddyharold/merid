import type { AreaCode, Direction, IndicatorId, ThemeId, Unit } from "@merid/domain";

import type { SnapshotReader } from "../ports";
import { loadCountryRecords } from "./country-records";
import { summarizeCountries } from "./country-summaries";
import type { CountrySummary } from "./country-summaries";

export type RegionIndicatorRow = {
  indicatorId: IndicatorId;
  themeId: ThemeId;
  unit: Unit;
  direction: Direction;
  decimals: number;
  year: number;
  regionValue: number | undefined;
  worldValue: number | undefined;
  isBetter: boolean | undefined;
};

export type RegionProfile = {
  generatedAt: string;
  region: { code: AreaCode; name: string };
  countries: ReadonlyArray<CountrySummary>;
  indicators: ReadonlyArray<RegionIndicatorRow>;
};

export class GetRegionProfile {
  constructor(private readonly reader: SnapshotReader) {}

  async execute(code: AreaCode): Promise<RegionProfile | undefined> {
    const [meta, areas] = await Promise.all([this.reader.meta(), this.reader.areas()]);
    const region = areas.find((area) => area.code === code && area.type === "region");
    if (!region) return undefined;

    const records = await loadCountryRecords(this.reader, areas);
    const members = records.filter((record) => record.regionCode === code);
    const countries = summarizeCountries(records, areas, meta.indicators)
      .filter((country) => country.regionCode === code)
      .toSorted(
        (left, right) =>
          (left.regionRank ?? Number.POSITIVE_INFINITY) -
            (right.regionRank ?? Number.POSITIVE_INFINITY) ||
          left.country.name.localeCompare(right.country.name),
      );

    return {
      generatedAt: meta.generatedAt,
      region: { code: region.code, name: region.name },
      countries,
      indicators: meta.indicators.flatMap((indicator) => {
        const entries = members.flatMap((member) => member.entries[indicator.id] ?? []);
        const sample = entries.find((entry) => entry.groups.region !== undefined) ?? entries[0];
        if (!sample) return [];

        const regionValue = sample.groups.region;
        const worldValue = sample.groups.world;

        return [
          {
            indicatorId: indicator.id,
            themeId: indicator.themeId,
            unit: indicator.unit,
            direction: indicator.direction,
            decimals: indicator.decimals,
            year: sample.year,
            regionValue,
            worldValue,
            isBetter: compare(indicator.direction, regionValue, worldValue),
          },
        ];
      }),
    };
  }
}

function compare(
  direction: Direction,
  regionValue: number | undefined,
  worldValue: number | undefined,
): boolean | undefined {
  if (regionValue === undefined || worldValue === undefined || direction === "neutral") {
    return undefined;
  }

  return direction === "higher_better" ? regionValue > worldValue : regionValue < worldValue;
}

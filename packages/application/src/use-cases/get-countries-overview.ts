import type { AreaCode } from "@merid/domain";

import type { SnapshotReader } from "../ports";
import type { SnapshotIndicator } from "../snapshot/types";
import { loadCountryRecords } from "./country-records";
import { summarizeCountries } from "./country-summaries";
import type { CountrySummary } from "./country-summaries";

export type RegionSummary = { code: AreaCode; name: string; countryCount: number };

export type CountriesOverview = {
  generatedAt: string;
  indicators: ReadonlyArray<SnapshotIndicator>;
  countries: ReadonlyArray<CountrySummary>;
  regions: ReadonlyArray<RegionSummary>;
};

export class GetCountriesOverview {
  constructor(private readonly reader: SnapshotReader) {}

  async execute(): Promise<CountriesOverview> {
    const [meta, areas] = await Promise.all([this.reader.meta(), this.reader.areas()]);
    const records = await loadCountryRecords(this.reader, areas);
    const countries = summarizeCountries(records, areas, meta.indicators);
    const regions = areas
      .filter((area) => area.type === "region")
      .map((area) => ({
        code: area.code,
        name: area.name,
        countryCount: countries.filter((country) => country.regionCode === area.code).length,
      }))
      .filter((region) => region.countryCount > 0)
      .toSorted((left, right) => left.name.localeCompare(right.name));

    return { generatedAt: meta.generatedAt, indicators: meta.indicators, countries, regions };
  }
}

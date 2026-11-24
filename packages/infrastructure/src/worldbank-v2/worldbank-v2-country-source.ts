import type { CountrySource } from "@merid/application";
import { toAreaCode } from "@merid/domain";
import type { Area, AreaCode, AreaType, Coordinates } from "@merid/domain";
import { z } from "zod";

import { DEFAULT_RETRY_OPTIONS, getJsonWithRetry } from "../http/get-json-with-retry";
import type { HttpClient, RetryOptions } from "../http/get-json-with-retry";

const COUNTRIES_URL = "https://api.worldbank.org/v2/country?format=json&per_page=400";
const AGGREGATES_REGION_ID = "NA";
const WORLD_CODE = "WLD";
const INCOME_GROUP_CODES: ReadonlySet<string> = new Set(["LIC", "LMC", "UMC", "HIC"]);

const referenceSchema = z.object({ id: z.string() });
const countrySchema = z.object({
  id: z.string(),
  iso2Code: z.string(),
  name: z.string(),
  region: referenceSchema,
  incomeLevel: referenceSchema,
  latitude: z.string(),
  longitude: z.string(),
});
const responseSchema = z.tuple([z.unknown(), z.array(countrySchema)]);

type CountryRow = z.infer<typeof countrySchema>;

export type WorldBankV2CountrySourceOptions = {
  http?: HttpClient;
  retry?: RetryOptions;
};

export class WorldBankV2CountrySource implements CountrySource {
  private readonly http: HttpClient;
  private readonly retry: RetryOptions;

  constructor(options: WorldBankV2CountrySourceOptions = {}) {
    this.http = options.http ?? fetch;
    this.retry = options.retry ?? DEFAULT_RETRY_OPTIONS;
  }

  async fetchAreas(): Promise<Area[]> {
    const json = await getJsonWithRetry(this.http, new URL(COUNTRIES_URL), this.retry);
    const [, rows] = responseSchema.parse(json);

    const regionCodes = collectRegionCodes(rows);

    return rows.map((row) => toArea(row, regionCodes));
  }
}

function collectRegionCodes(rows: ReadonlyArray<CountryRow>): ReadonlySet<string> {
  const countryRows = rows.filter((row) => row.region.id !== AGGREGATES_REGION_ID);

  return new Set(countryRows.map((row) => row.region.id));
}

function toArea(row: CountryRow, regionCodes: ReadonlySet<string>): Area {
  const isAggregate = row.region.id === AGGREGATES_REGION_ID;

  return {
    code: toAreaCode(row.id),
    iso2: isAggregate ? undefined : row.iso2Code,
    name: row.name.trim(),
    type: isAggregate ? classifyAggregate(row.id, regionCodes) : "country",
    regionCode: isAggregate ? undefined : toOptionalAreaCode(row.region.id),
    incomeCode: isAggregate ? undefined : toOptionalAreaCode(row.incomeLevel.id),
    capital: isAggregate ? undefined : toCoordinates(row),
  };
}

function classifyAggregate(code: string, regionCodes: ReadonlySet<string>): AreaType {
  if (code === WORLD_CODE) return "world";
  if (INCOME_GROUP_CODES.has(code)) return "income_group";
  if (regionCodes.has(code)) return "region";

  return "other_aggregate";
}

function toCoordinates(row: CountryRow): Coordinates | undefined {
  const latitude = Number.parseFloat(row.latitude);
  const longitude = Number.parseFloat(row.longitude);
  if (Number.isNaN(latitude) || Number.isNaN(longitude)) return undefined;

  return { latitude, longitude };
}

function toOptionalAreaCode(value: string): AreaCode | undefined {
  return value === "" ? undefined : toAreaCode(value);
}

import type { ObservationSource } from "@merid/application";
import type { Indicator, RawObservation } from "@merid/domain";
import { z } from "zod";

import { DEFAULT_RETRY_OPTIONS, getJsonWithRetry, sleep } from "../http/get-json-with-retry";
import type { HttpClient, RetryOptions } from "../http/get-json-with-retry";

export const DATA360_DATA_URL = "https://data360api.worldbank.org/data360/data";
const PAGE_SIZE = 1_000;
const DEFAULT_DELAY_BETWEEN_PAGES_MS = 300;

const rowSchema = z.object({
  REF_AREA: z.string(),
  TIME_PERIOD: z.string(),
  OBS_VALUE: z.string().nullish(),
  OBS_STATUS: z.string().nullish(),
  SEX: z.string().optional(),
  AGE: z.string().optional(),
  URBANISATION: z.string().optional(),
  COMP_BREAKDOWN_1: z.string().optional(),
  COMP_BREAKDOWN_2: z.string().optional(),
  COMP_BREAKDOWN_3: z.string().optional(),
});
const pageSchema = z.object({ value: z.array(rowSchema) });

type Row = z.infer<typeof rowSchema>;

export type Data360ObservationSourceOptions = {
  http?: HttpClient;
  delayBetweenPagesMs?: number;
  retry?: RetryOptions;
};

export class Data360ObservationSource implements ObservationSource {
  private readonly http: HttpClient;
  private readonly delayBetweenPagesMs: number;
  private readonly retry: RetryOptions;

  constructor(options: Data360ObservationSourceOptions = {}) {
    this.http = options.http ?? fetch;
    this.delayBetweenPagesMs = options.delayBetweenPagesMs ?? DEFAULT_DELAY_BETWEEN_PAGES_MS;
    this.retry = options.retry ?? DEFAULT_RETRY_OPTIONS;
  }

  async fetch(indicator: Indicator): Promise<RawObservation[]> {
    const rows: RawObservation[] = [];

    for (let skip = 0; ; skip += PAGE_SIZE) {
      const page = await this.fetchPage(indicator, skip);
      rows.push(...page.map(toRawObservation));

      if (page.length < PAGE_SIZE) break;

      await sleep(this.delayBetweenPagesMs);
    }

    return rows;
  }

  private async fetchPage(indicator: Indicator, skip: number): Promise<Row[]> {
    const url = new URL(DATA360_DATA_URL);
    url.searchParams.set("DATABASE_ID", indicator.databaseId);
    url.searchParams.set("INDICATOR", indicator.data360Id);
    url.searchParams.set("skip", String(skip));

    const json = await getJsonWithRetry(this.http, url, this.retry);

    return pageSchema.parse(json).value;
  }
}

function toRawObservation(row: Row): RawObservation {
  return {
    areaCode: row.REF_AREA,
    period: row.TIME_PERIOD,
    value: row.OBS_VALUE ?? null,
    status: row.OBS_STATUS ?? null,
    sex: row.SEX,
    age: row.AGE,
    urbanisation: row.URBANISATION,
    breakdowns: [row.COMP_BREAKDOWN_1, row.COMP_BREAKDOWN_2, row.COMP_BREAKDOWN_3],
  };
}

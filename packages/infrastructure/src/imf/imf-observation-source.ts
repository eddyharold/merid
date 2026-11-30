import type { Clock, ObservationSource } from "@merid/application";
import type { Indicator, RawObservation } from "@merid/domain";
import { z } from "zod";

import { DEFAULT_RETRY_OPTIONS, getJsonWithRetry } from "../http/get-json-with-retry";
import type { HttpClient, RetryOptions } from "../http/get-json-with-retry";
import { MERID_HEADERS } from "../http/client-headers";

export const IMF_DATAMAPPER_URL = "https://www.imf.org/external/datamapper/api/v1";

const valueSchema = z.union([z.number(), z.string()]).nullable();
// The payload carries a stray `"": null` entry beside the requested series.
const seriesSchema = z.object({
  values: z.record(z.string(), z.record(z.string(), z.record(z.string(), valueSchema)).nullable()),
});

export type ImfObservationSourceOptions = {
  clock: Clock;
  http?: HttpClient;
  retry?: RetryOptions;
};

export class ImfObservationSource implements ObservationSource {
  private readonly clock: Clock;
  private readonly http: HttpClient;
  private readonly retry: RetryOptions;

  constructor(options: ImfObservationSourceOptions) {
    this.clock = options.clock;
    this.http = options.http ?? fetch;
    this.retry = options.retry ?? DEFAULT_RETRY_OPTIONS;
  }

  async fetch(indicator: Indicator): Promise<RawObservation[]> {
    const url = new URL(`${IMF_DATAMAPPER_URL}/${indicator.data360Id}`);
    const json = await getJsonWithRetry(this.http, url, this.retry, MERID_HEADERS);
    const byArea = seriesSchema.parse(json).values[indicator.data360Id] ?? {};

    // Every WEO series runs to the end of its projection horizon, so years from the current one
    // on are forecasts and are dropped.
    const lastYear = this.clock.now().getUTCFullYear() - 1;
    const rows: RawObservation[] = [];

    for (const [areaCode, byYear] of Object.entries(byArea)) {
      for (const [period, value] of Object.entries(byYear)) {
        if (Number(period) > lastYear) continue;

        rows.push({
          areaCode,
          period,
          value: value === null ? null : String(value),
          status: null,
          sex: undefined,
          age: undefined,
          urbanisation: undefined,
          breakdowns: [],
        });
      }
    }

    return rows;
  }
}

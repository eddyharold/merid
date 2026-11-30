import type { IndicatorCatalog } from "@merid/application";
import { z } from "zod";

import { MERID_HEADERS } from "../http/client-headers";
import { DEFAULT_RETRY_OPTIONS, getJsonWithRetry } from "../http/get-json-with-retry";
import type { HttpClient, RetryOptions } from "../http/get-json-with-retry";
import { WHO_GHO_URL } from "./who-gho";

const catalogSchema = z.object({ value: z.array(z.object({ IndicatorCode: z.string() })) });

export type WhoIndicatorCatalogOptions = {
  http?: HttpClient;
  retry?: RetryOptions;
};

export class WhoIndicatorCatalog implements IndicatorCatalog {
  private readonly http: HttpClient;
  private readonly retry: RetryOptions;

  constructor(options: WhoIndicatorCatalogOptions = {}) {
    this.http = options.http ?? fetch;
    this.retry = options.retry ?? DEFAULT_RETRY_OPTIONS;
  }

  async listIds(): Promise<ReadonlySet<string>> {
    const url = new URL(`${WHO_GHO_URL}/Indicator`);
    url.searchParams.set("$select", "IndicatorCode");

    const json = await getJsonWithRetry(this.http, url, this.retry, MERID_HEADERS);

    return new Set(catalogSchema.parse(json).value.map((item) => item.IndicatorCode));
  }
}

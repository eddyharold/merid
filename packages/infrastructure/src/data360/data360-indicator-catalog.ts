import type { IndicatorCatalog } from "@merid/application";
import { z } from "zod";

import { DEFAULT_RETRY_OPTIONS, getJsonWithRetry } from "../http/get-json-with-retry";
import type { HttpClient, RetryOptions } from "../http/get-json-with-retry";

const DATA360_INDICATORS_URL = "https://data360api.worldbank.org/data360/indicators";
const idsSchema = z.array(z.string());

export type Data360IndicatorCatalogOptions = {
  http?: HttpClient;
  retry?: RetryOptions;
};

export class Data360IndicatorCatalog implements IndicatorCatalog {
  private readonly http: HttpClient;
  private readonly retry: RetryOptions;

  constructor(options: Data360IndicatorCatalogOptions = {}) {
    this.http = options.http ?? fetch;
    this.retry = options.retry ?? DEFAULT_RETRY_OPTIONS;
  }

  async listIds(databaseId: string): Promise<ReadonlySet<string>> {
    const url = new URL(DATA360_INDICATORS_URL);
    url.searchParams.set("datasetId", databaseId);

    const json = await getJsonWithRetry(this.http, url, this.retry);

    return new Set(idsSchema.parse(json));
  }
}

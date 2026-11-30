import type { IndicatorCatalog } from "@merid/application";
import { z } from "zod";

import { DEFAULT_RETRY_OPTIONS, getJsonWithRetry } from "../http/get-json-with-retry";
import type { HttpClient, RetryOptions } from "../http/get-json-with-retry";
import { MERID_HEADERS } from "../http/client-headers";
import { IMF_DATAMAPPER_URL } from "./imf-observation-source";

const catalogSchema = z.object({ indicators: z.record(z.string(), z.unknown()) });

export type ImfIndicatorCatalogOptions = {
  http?: HttpClient;
  retry?: RetryOptions;
};

export class ImfIndicatorCatalog implements IndicatorCatalog {
  private readonly http: HttpClient;
  private readonly retry: RetryOptions;

  constructor(options: ImfIndicatorCatalogOptions = {}) {
    this.http = options.http ?? fetch;
    this.retry = options.retry ?? DEFAULT_RETRY_OPTIONS;
  }

  async listIds(): Promise<ReadonlySet<string>> {
    const json = await getJsonWithRetry(
      this.http,
      new URL(`${IMF_DATAMAPPER_URL}/indicators`),
      this.retry,
      MERID_HEADERS,
    );

    return new Set(Object.keys(catalogSchema.parse(json).indicators));
  }
}

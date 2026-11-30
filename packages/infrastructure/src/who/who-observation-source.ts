import type { ObservationSource } from "@merid/application";
import type { Indicator, RawObservation } from "@merid/domain";
import { TOTAL_CODE } from "@merid/domain";
import { z } from "zod";

import { MERID_HEADERS } from "../http/client-headers";
import { DEFAULT_RETRY_OPTIONS, getJsonWithRetry } from "../http/get-json-with-retry";
import type { HttpClient, RetryOptions } from "../http/get-json-with-retry";
import { WHO_GHO_URL } from "./who-gho";

const SEX_CODES: Readonly<Record<string, string>> = {
  SEX_BTSX: TOTAL_CODE,
  SEX_MLE: "M",
  SEX_FMLE: "F",
};

const rowSchema = z.object({
  SpatialDim: z.string(),
  TimeDim: z.number(),
  Dim1Type: z.string().nullish(),
  Dim1: z.string().nullish(),
  Dim2: z.string().nullish(),
  Dim3: z.string().nullish(),
  NumericValue: z.number().nullish(),
});
const responseSchema = z.object({ value: z.array(rowSchema) });

type Row = z.infer<typeof rowSchema>;

export type WhoObservationSourceOptions = {
  http?: HttpClient;
  retry?: RetryOptions;
};

export class WhoObservationSource implements ObservationSource {
  private readonly http: HttpClient;
  private readonly retry: RetryOptions;

  constructor(options: WhoObservationSourceOptions = {}) {
    this.http = options.http ?? fetch;
    this.retry = options.retry ?? DEFAULT_RETRY_OPTIONS;
  }

  async fetch(indicator: Indicator): Promise<RawObservation[]> {
    const url = new URL(`${WHO_GHO_URL}/${indicator.data360Id}`);
    url.searchParams.set("$filter", "SpatialDimType eq 'COUNTRY'");

    const json = await getJsonWithRetry(this.http, url, this.retry, MERID_HEADERS);

    return responseSchema.parse(json).value.map(toRawObservation);
  }
}

// The GHO has no `_Z`/`_T` convention: only a SEX dimension maps onto the project's codes, and any
// other first dimension is passed as a breakdown so the row is dropped unless it is a total.
function toRawObservation(row: Row): RawObservation {
  const isSex = row.Dim1Type === "SEX";
  const dim1 = row.Dim1 ?? undefined;

  return {
    areaCode: row.SpatialDim,
    period: String(row.TimeDim),
    value:
      row.NumericValue === null || row.NumericValue === undefined ? null : String(row.NumericValue),
    status: null,
    sex: isSex && dim1 !== undefined ? (SEX_CODES[dim1] ?? dim1) : undefined,
    age: row.Dim2 ?? undefined,
    urbanisation: undefined,
    breakdowns: [isSex ? undefined : dim1, row.Dim3 ?? undefined],
  };
}

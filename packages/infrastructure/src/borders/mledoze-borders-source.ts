import type { BordersSource } from "@merid/application";
import { isAreaCode } from "@merid/domain";
import type { AreaCode, LandBorders } from "@merid/domain";
import { z } from "zod";

import { DEFAULT_RETRY_OPTIONS, getJsonWithRetry } from "../http/get-json-with-retry";
import type { HttpClient, RetryOptions } from "../http/get-json-with-retry";

const COUNTRIES_URL = "https://raw.githubusercontent.com/mledoze/countries/master/countries.json";

// The dataset codes Kosovo "UNK"; the World Bank uses "XKX".
const CODE_ALIASES: ReadonlyMap<string, string> = new Map([["UNK", "XKX"]]);

const countriesSchema = z.array(z.object({ cca3: z.string(), borders: z.array(z.string()) }));

export type MledozeBordersSourceOptions = {
  http?: HttpClient;
  retry?: RetryOptions;
};

export class MledozeBordersSource implements BordersSource {
  private readonly http: HttpClient;
  private readonly retry: RetryOptions;

  constructor(options: MledozeBordersSourceOptions = {}) {
    this.http = options.http ?? fetch;
    this.retry = options.retry ?? DEFAULT_RETRY_OPTIONS;
  }

  async fetchBorders(): Promise<LandBorders> {
    const json = await getJsonWithRetry(this.http, new URL(COUNTRIES_URL), this.retry);
    const countries = countriesSchema.parse(json);

    const bordersByCode = new Map<AreaCode, ReadonlyArray<AreaCode>>();
    for (const country of countries) {
      const code = normalizeCode(country.cca3);
      if (!code) continue;

      bordersByCode.set(
        code,
        country.borders.flatMap((border) => normalizeCode(border) ?? []),
      );
    }

    return bordersByCode;
  }
}

function normalizeCode(value: string): AreaCode | undefined {
  const code = CODE_ALIASES.get(value) ?? value;

  return isAreaCode(code) ? code : undefined;
}

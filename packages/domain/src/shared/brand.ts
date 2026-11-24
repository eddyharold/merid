export type Brand<T, B extends string> = T & { readonly __brand: B };

export type Iso3 = Brand<string, "Iso3">;
export type AreaCode = Brand<string, "AreaCode">;
export type IndicatorId = Brand<string, "IndicatorId">;
export type RunId = Brand<string, "RunId">;

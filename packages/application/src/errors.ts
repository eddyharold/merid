export class MissingSimilarityDataError extends Error {
  override readonly name = "MissingSimilarityDataError";

  constructor(indicatorId: string) {
    super(`Similar areas need the "${indicatorId}" indicator, but it was not collected`);
  }
}

export class SourceUnavailableError extends Error {
  override readonly name = "SourceUnavailableError";

  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
  }
}

export class SourceUnavailableError extends Error {
  override readonly name = "SourceUnavailableError";

  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
  }
}

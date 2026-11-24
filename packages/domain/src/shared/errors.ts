export class InvalidAreaCodeError extends Error {
  override readonly name = "InvalidAreaCodeError";

  constructor(value: string) {
    super(`Invalid area code: "${value}"`);
  }
}

export class InvalidIso3Error extends Error {
  override readonly name = "InvalidIso3Error";

  constructor(value: string) {
    super(`Invalid ISO3 code: "${value}"`);
  }
}

export class InvalidRunIdError extends Error {
  override readonly name = "InvalidRunIdError";

  constructor(value: string) {
    super(`Invalid run id: "${value}"`);
  }
}

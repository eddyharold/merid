import { SourceUnavailableError } from "@merid/application";

export type HttpClient = typeof fetch;

export type RetryOptions = {
  maxAttempts: number;
  baseDelayMs: number;
  timeoutMs: number;
};

export const DEFAULT_RETRY_OPTIONS: RetryOptions = {
  maxAttempts: 4,
  baseDelayMs: 1_000,
  timeoutMs: 60_000,
};

const TOO_MANY_REQUESTS = 429;
const SERVER_ERROR_FROM = 500;

export function sleep(durationMs: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, durationMs));
}

export async function getJsonWithRetry(
  http: HttpClient,
  url: URL,
  options: RetryOptions = DEFAULT_RETRY_OPTIONS,
  headers: Record<string, string> = {},
): Promise<unknown> {
  let lastError: unknown;

  for (let attempt = 0; attempt < options.maxAttempts; attempt++) {
    try {
      const response = await http(url, { headers, signal: AbortSignal.timeout(options.timeoutMs) });
      if (response.ok) return await response.json();

      const isRetryable =
        response.status === TOO_MANY_REQUESTS || response.status >= SERVER_ERROR_FROM;
      if (!isRetryable) throw new SourceUnavailableError(`HTTP ${response.status} for ${url.href}`);

      lastError = new Error(`HTTP ${response.status}`);
    } catch (error) {
      if (error instanceof SourceUnavailableError) throw error;

      lastError = error;
    }

    await sleep(options.baseDelayMs * 2 ** attempt);
  }

  throw new SourceUnavailableError(
    `Source unavailable after ${options.maxAttempts} attempts: ${url.href}`,
    {
      cause: lastError,
    },
  );
}

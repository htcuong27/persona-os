export interface Retry429Options {
  maxRetries?: number;
  maxDelayMs?: number;
  baseDelayMs?: number;
  bufferMs?: number;
  sleep?: (ms: number) => Promise<void>;
}

const DEFAULT_MAX_RETRIES = 2;
const DEFAULT_MAX_DELAY_MS = 5_000;
const DEFAULT_BASE_DELAY_MS = 1_000;
const DEFAULT_BUFFER_MS = 100;

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Extracts a retry delay in milliseconds from a `Retry-After` header or
 * upstream rate-limit error message (e.g. Groq's `Please try again in 825ms`
 * or `try again in 1.5s` / `try again in 2m3s`).
 */
export function parseRetryAfterMs(
  retryAfterHeader: string | null | undefined,
  errorBody = '',
): number | null {
  if (retryAfterHeader) {
    const trimmed = retryAfterHeader.trim();
    const numericSeconds = Number(trimmed);
    if (Number.isFinite(numericSeconds) && numericSeconds >= 0) {
      return Math.ceil(numericSeconds * 1_000);
    }
    const dateMs = Date.parse(trimmed);
    if (Number.isFinite(dateMs)) {
      return Math.max(0, dateMs - Date.now());
    }
  }

  if (errorBody) {
    const minSecMatch = errorBody.match(/try again in\s+(\d+)\s*m\s*(\d+(?:\.\d+)?)\s*s/i);
    if (minSecMatch) {
      const minutes = Number(minSecMatch[1]);
      const seconds = Number(minSecMatch[2]);
      if (Number.isFinite(minutes) && Number.isFinite(seconds)) {
        return Math.ceil((minutes * 60 + seconds) * 1_000);
      }
    }

    const durationMatch = errorBody.match(
      /(?:try again in|retry after)\s+(\d+(?:\.\d+)?)\s*(ms|s|m)\b/i,
    );
    if (durationMatch) {
      const value = Number(durationMatch[1]);
      const unit = durationMatch[2].toLowerCase();
      if (Number.isFinite(value) && value >= 0) {
        if (unit === 'ms') return Math.ceil(value);
        if (unit === 's') return Math.ceil(value * 1_000);
        if (unit === 'm') return Math.ceil(value * 60_000);
      }
    }
  }

  return null;
}

/**
 * Retries HTTP 429 and 503 responses using `Retry-After` or parsed body wait hints,
 * bounded by `maxRetries` and `maxDelayMs`. If the upstream asks to wait longer
 * than `maxDelayMs` (e.g. daily quota exhaustion), fails fast without sleeping
 * and returns a Response preserving the original status and body.
 */
export async function fetchWith429Retry(
  doFetch: () => Promise<Response>,
  options: Retry429Options = {},
): Promise<Response> {
  const maxRetries = options.maxRetries ?? DEFAULT_MAX_RETRIES;
  const maxDelayMs = options.maxDelayMs ?? DEFAULT_MAX_DELAY_MS;
  const baseDelayMs = options.baseDelayMs ?? DEFAULT_BASE_DELAY_MS;
  const bufferMs = options.bufferMs ?? DEFAULT_BUFFER_MS;
  const sleep = options.sleep ?? defaultSleep;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const response = await doFetch();
    if (![429, 503].includes(response.status) || attempt >= maxRetries) {
      return response;
    }

    const retryAfterHeader = response.headers.get('retry-after');
    const bodyText = await response.text().catch(() => '');
    const parsedMs = parseRetryAfterMs(retryAfterHeader, bodyText);

    if (parsedMs !== null && parsedMs > maxDelayMs) {
      return new Response(bodyText, {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
      });
    }

    const delayMs =
      parsedMs !== null
        ? Math.min(parsedMs + bufferMs, maxDelayMs)
        : Math.min(baseDelayMs * 2 ** attempt, maxDelayMs);

    await sleep(delayMs);
  }

  return doFetch();
}

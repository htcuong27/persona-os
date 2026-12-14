import { isRecord, jsonResponse } from './types';

/**
 * Constant-time UTF-8 string comparison to prevent timing side-channels on HMAC/secret checks.
 */
export function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const aBytes = enc.encode(a);
  const bBytes = enc.encode(b);
  const maxLen = Math.max(aBytes.length, bBytes.length);
  let diff = aBytes.length ^ bBytes.length;

  for (let i = 0; i < maxLen; i += 1) {
    const ba = i < aBytes.length ? aBytes[i] : 0;
    const bb = i < bBytes.length ? bBytes[i] : 0;
    diff |= ba ^ bb;
  }

  return diff === 0;
}

function isPrivateOrReservedIpv4(octets: number[]): boolean {
  const [a, b] = octets;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
  if (a === 127) return true; // 127.0.0.0/8 (loopback)
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 (link-local / cloud metadata)
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a >= 224) return true; // 224.0.0.0/4 multicast + 240.0.0.0/4 reserved
  return false;
}

/**
 * Validates that an outbound URL is public HTTPS without credentials, localhost,
 * private/reserved IPv4, IPv6, or internal domain names (SSRF protection).
 */
export function validateOutboundUrl(
  rawUrl: string,
): { ok: true; url: URL } | { ok: false; error: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { ok: false, error: 'Outbound URL is required.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'Invalid URL format.' };
  }

  if (parsed.protocol !== 'https:') {
    return { ok: false, error: 'Only https:// URLs are allowed.' };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, error: 'URLs with embedded credentials are not allowed.' };
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (!host || !host.includes('.')) {
    return { ok: false, error: 'Hostname must be a valid public domain.' };
  }

  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.home.arpa')
  ) {
    return { ok: false, error: 'Local and internal hostnames are not allowed.' };
  }

  if (host.includes(':')) {
    return { ok: false, error: 'IPv6 literal addresses are not allowed.' };
  }

  const labels = host.split('.');
  // Block single integer / hex / octal IP representations
  if (/^\d+$/.test(host) || /^0x[0-9a-f]+$/i.test(host)) {
    return { ok: false, error: 'Numeric or hex IP hosts are not allowed.' };
  }

  if (labels.length === 4 && labels.every((seg) => /^(?:0x[0-9a-f]+|\d+)$/i.test(seg))) {
    // Reject octal or hex segments explicitly
    if (labels.some((seg) => /^0x/i.test(seg) || (seg.length > 1 && seg.startsWith('0')))) {
      return { ok: false, error: 'Non-standard IPv4 notation is not allowed.' };
    }
    const octets = labels.map((seg) => Number(seg));
    if (octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
      return { ok: false, error: 'Invalid IPv4 address.' };
    }
    if (isPrivateOrReservedIpv4(octets)) {
      return { ok: false, error: 'Private or reserved IPv4 addresses are not allowed.' };
    }
  }

  return { ok: true, url: parsed };
}

export async function fetchWithTimeout(
  input: string | URL,
  init: RequestInit = {},
  timeoutMs = 15_000,
): Promise<Response> {
  return fetch(input, {
    ...init,
    signal: init.signal ?? AbortSignal.timeout(timeoutMs),
  });
}

export { fetchWith429Retry, parseRetryAfterMs } from '../src/utils/copilot/retry';

export async function readBoundedText(
  request: Request,
  maxBytes: number,
): Promise<{ ok: true; text: string } | { ok: false; response: Response }> {
  const contentLengthHeader = request.headers.get('Content-Length');
  if (contentLengthHeader !== null) {
    const contentLength = Number(contentLengthHeader);
    if (Number.isFinite(contentLength) && contentLength > maxBytes) {
      return {
        ok: false,
        response: jsonResponse({ ok: false, error: 'Request payload too large.' }, 413),
      };
    }
  }

  const text = await request.text();
  const byteLength = new TextEncoder().encode(text).byteLength;
  if (byteLength > maxBytes) {
    return {
      ok: false,
      response: jsonResponse({ ok: false, error: 'Request payload too large.' }, 413),
    };
  }

  return { ok: true, text };
}

export function safeDecodeURIComponent(raw: string): string | null {
  try {
    return decodeURIComponent(raw);
  } catch {
    return null;
  }
}

export async function readUpstreamErrorSnippet(upstream: Response): Promise<string> {
  const raw = await upstream.text().catch(() => '');
  if (!raw) return '';
  try {
    const parsed: unknown = JSON.parse(raw);
    if (isRecord(parsed)) {
      if (isRecord(parsed.error) && typeof parsed.error.message === 'string') {
        return parsed.error.message.replace(/\s+/g, ' ').trim().slice(0, 220);
      }
      if (typeof parsed.detail === 'string') {
        return parsed.detail.replace(/\s+/g, ' ').trim().slice(0, 220);
      }
      if (typeof parsed.message === 'string') {
        return parsed.message.replace(/\s+/g, ' ').trim().slice(0, 220);
      }
    }
  } catch {
    // Non-JSON upstream error
  }
  return raw.replace(/\s+/g, ' ').trim().slice(0, 220);
}

import type { PersonaOSExportPayload } from '../types/models';
import { isPersonaOSExportPayload, isRecord } from './exportImport/validators';

export interface SyncOperationResult {
  ok: boolean;
  message: string;
  skipped?: boolean;
  sessionRevoked?: boolean;
}

export interface PullAllResult {
  ok: boolean;
  message: string;
  payloads: PersonaOSExportPayload[];
  sessionRevoked?: boolean;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function compressPayloadText(
  jsonText: string,
): Promise<{ encoding: 'gzip-base64' | 'json'; payloadData: string }> {
  if (typeof CompressionStream === 'undefined') {
    return { encoding: 'json', payloadData: jsonText };
  }
  const stream = new Blob([jsonText]).stream().pipeThrough(new CompressionStream('gzip'));
  const buffer = await new Response(stream).arrayBuffer();
  return {
    encoding: 'gzip-base64',
    payloadData: bytesToBase64(new Uint8Array(buffer)),
  };
}

async function decompressPayloadText(
  encoding: string,
  payloadData: string,
): Promise<string> {
  if (encoding !== 'gzip-base64' || typeof DecompressionStream === 'undefined') {
    return payloadData;
  }
  const bytes = base64ToBytes(payloadData);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const stream = new Blob([copy.buffer]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).text();
}

function isSessionRevokedResponse(status: number, body: unknown): boolean {
  return status === 401 && isRecord(body) && body.code === 'SESSION_REVOKED';
}

export async function testCloudSyncConnectionApi(): Promise<SyncOperationResult> {
  try {
    const res = await fetch('/api/sync/manifest', {
      method: 'GET',
      credentials: 'same-origin',
    });
    const data: unknown = await res.json().catch(() => null);
    if (isSessionRevokedResponse(res.status, data)) {
      return {
        ok: false,
        sessionRevoked: true,
        message: 'Session revoked: signed in on another device.',
      };
    }
    if (!res.ok) {
      const err = isRecord(data) && typeof data.error === 'string' ? data.error : `HTTP ${res.status}`;
      return { ok: false, message: err };
    }
    const count = isRecord(data) && Array.isArray(data.personas) ? data.personas.length : 0;
    return {
      ok: true,
      message: `Connected to Persona OS Cloud (${count} persona snapshot${count === 1 ? '' : 's'}).`,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Network error.',
    };
  }
}

export async function pushPersonaSnapshotApi(
  payload: PersonaOSExportPayload,
): Promise<SyncOperationResult> {
  try {
    // Strip volatile exportedAt from hash calculation so unchanged data skips D1 write
    const stableForHash = JSON.stringify({
      ...payload,
      exportedAt: '',
    });
    const contentHash = await sha256Hex(stableForHash);
    const fullJson = JSON.stringify(payload);
    const { encoding, payloadData } = await compressPayloadText(fullJson);

    const res = await fetch(`/api/sync/persona/${encodeURIComponent(payload.persona.id)}`, {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        personaName: payload.persona.name,
        contentHash,
        encoding,
        payloadData,
      }),
    });

    const data: unknown = await res.json().catch(() => null);
    if (isSessionRevokedResponse(res.status, data)) {
      return {
        ok: false,
        sessionRevoked: true,
        message: 'Session revoked: signed in on another device.',
      };
    }

    if (!res.ok) {
      const err = isRecord(data) && typeof data.error === 'string' ? data.error : `HTTP ${res.status}`;
      return { ok: false, message: `Push failed: ${err}` };
    }

    const skipped = isRecord(data) && data.skipped === true;
    const kb = (payloadData.length / 1024).toFixed(1);
    return {
      ok: true,
      skipped,
      message: skipped
        ? `"${payload.persona.name}" unchanged — skipped upload.`
        : `Pushed "${payload.persona.name}" (${kb} KB ${encoding === 'gzip-base64' ? 'gzip' : 'json'}).`,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Network error while pushing snapshot.',
    };
  }
}

export async function pullAllPersonaSnapshotsApi(): Promise<PullAllResult> {
  try {
    const res = await fetch('/api/sync/pull', {
      method: 'GET',
      credentials: 'same-origin',
    });

    const data: unknown = await res.json().catch(() => null);
    if (isSessionRevokedResponse(res.status, data)) {
      return {
        ok: false,
        sessionRevoked: true,
        payloads: [],
        message: 'Session revoked: signed in on another device.',
      };
    }

    if (!res.ok || !isRecord(data) || !Array.isArray(data.snapshots)) {
      const err = isRecord(data) && typeof data.error === 'string' ? data.error : `HTTP ${res.status}`;
      return { ok: false, payloads: [], message: `Pull failed: ${err}` };
    }

    if (data.snapshots.length === 0) {
      return {
        ok: false,
        payloads: [],
        message: 'No cloud snapshots found for your account yet.',
      };
    }

    const payloads: PersonaOSExportPayload[] = [];
    for (const item of data.snapshots) {
      if (
        !isRecord(item) ||
        typeof item.payloadData !== 'string' ||
        typeof item.encoding !== 'string'
      ) {
        continue;
      }
      const jsonText = await decompressPayloadText(item.encoding, item.payloadData);
      const parsed: unknown = JSON.parse(jsonText);
      if (isPersonaOSExportPayload(parsed)) {
        payloads.push(parsed);
      }
    }

    if (payloads.length === 0) {
      return {
        ok: false,
        payloads: [],
        message: 'Cloud snapshots could not be validated.',
      };
    }

    return {
      ok: true,
      payloads,
      message: `Pulled ${payloads.length} persona snapshot${payloads.length === 1 ? '' : 's'} from Cloud.`,
    };
  } catch (err) {
    return {
      ok: false,
      payloads: [],
      message: err instanceof Error ? err.message : 'Network error while pulling snapshots.',
    };
  }
}

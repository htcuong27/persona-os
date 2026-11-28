import type { CloudSyncConfig, PersonaOSExportPayload } from '../types/models';
import { isPersonaOSExportPayload, isRecord } from './exportImport/validators';

export const SUPABASE_SYNC_SQL = `create table if not exists public.persona_os_snapshots (
  workspace_key text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

-- Optional: allow anon key read/write for personal/team workspace
alter table public.persona_os_snapshots enable row level security;
create policy "Allow workspace sync" on public.persona_os_snapshots
  for all using (true) with check (true);`;

function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

function buildSupabaseTableUrl(config: CloudSyncConfig): string {
  const base = normalizeBaseUrl(config.endpointUrl);
  const table = encodeURIComponent(config.tableName.trim() || 'persona_os_snapshots');
  return `${base}/rest/v1/${table}`;
}

function buildSupabaseHeaders(config: CloudSyncConfig, extra?: Record<string, string>): HeadersInit {
  const apiKey = config.apiKey.trim();
  return {
    'Content-Type': 'application/json',
    apikey: apiKey,
    Authorization: `Bearer ${apiKey}`,
    ...extra,
  };
}

function buildCustomHeaders(config: CloudSyncConfig): HeadersInit {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (config.apiKey.trim()) {
    headers.Authorization = `Bearer ${config.apiKey.trim()}`;
  }
  return headers;
}

export async function testCloudSyncEndpoint(config: CloudSyncConfig): Promise<{
  ok: boolean;
  message: string;
}> {
  if (config.provider === 'none') {
    return { ok: true, message: 'Local-first offline mode active.' };
  }

  if (!config.endpointUrl.trim()) {
    return { ok: false, message: 'Endpoint URL is required.' };
  }

  try {
    if (config.provider === 'supabase-rest') {
      if (!config.apiKey.trim()) {
        return { ok: false, message: 'Supabase anon/service API key is required.' };
      }
      const url = `${buildSupabaseTableUrl(config)}?select=workspace_key,updated_at&limit=1`;
      const res = await fetch(url, {
        method: 'GET',
        headers: buildSupabaseHeaders(config),
      });
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        return { ok: false, message: `HTTP ${res.status}: ${text.slice(0, 140)}` };
      }
      return { ok: true, message: 'Connected to Supabase REST table.' };
    }

    const res = await fetch(normalizeBaseUrl(config.endpointUrl), {
      method: 'GET',
      headers: buildCustomHeaders(config),
    });
    if (!res.ok) {
      return { ok: false, message: `HTTP ${res.status} from custom endpoint.` };
    }
    return { ok: true, message: 'Connected to Custom REST endpoint.' };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Network error during connection test.',
    };
  }
}

export async function pushSnapshotToCloud(
  config: CloudSyncConfig,
  payload: PersonaOSExportPayload,
): Promise<{ ok: boolean; message: string }> {
  if (config.provider === 'none') {
    return { ok: false, message: 'Cloud Sync provider is set to Offline.' };
  }
  if (!config.endpointUrl.trim()) {
    return { ok: false, message: 'Endpoint URL is required.' };
  }

  try {
    if (config.provider === 'supabase-rest') {
      const workspaceKey = config.workspaceKey.trim() || 'default-workspace';
      const url = `${buildSupabaseTableUrl(config)}?on_conflict=workspace_key`;
      const res = await fetch(url, {
        method: 'POST',
        headers: buildSupabaseHeaders(config, {
          Prefer: 'resolution=merge-duplicates,return=minimal',
        }),
        body: JSON.stringify({
          workspace_key: workspaceKey,
          payload,
          updated_at: new Date().toISOString(),
        }),
      });

      if (!res.ok) {
        const text = await res.text().catch(() => '');
        return { ok: false, message: `Supabase push failed (${res.status}): ${text.slice(0, 160)}` };
      }
      return {
        ok: true,
        message: `Pushed "${payload.persona.name}" to ${workspaceKey}.`,
      };
    }

    const res = await fetch(normalizeBaseUrl(config.endpointUrl), {
      method: 'PUT',
      headers: buildCustomHeaders(config),
      body: JSON.stringify({
        workspaceKey: config.workspaceKey.trim() || 'default-workspace',
        updatedAt: new Date().toISOString(),
        payload,
      }),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      return { ok: false, message: `Push failed (${res.status}): ${text.slice(0, 160)}` };
    }

    return {
      ok: true,
      message: `Pushed "${payload.persona.name}" to custom endpoint.`,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Network error while pushing snapshot.',
    };
  }
}

export async function pullSnapshotFromCloud(config: CloudSyncConfig): Promise<{
  ok: boolean;
  message: string;
  payload?: PersonaOSExportPayload;
}> {
  if (config.provider === 'none') {
    return { ok: false, message: 'Cloud Sync provider is set to Offline.' };
  }
  if (!config.endpointUrl.trim()) {
    return { ok: false, message: 'Endpoint URL is required.' };
  }

  try {
    let rawData: unknown;

    if (config.provider === 'supabase-rest') {
      const workspaceKey = encodeURIComponent(config.workspaceKey.trim() || 'default-workspace');
      const url = `${buildSupabaseTableUrl(config)}?workspace_key=eq.${workspaceKey}&select=payload,updated_at&limit=1`;
      const res = await fetch(url, {
        method: 'GET',
        headers: buildSupabaseHeaders(config),
      });
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        return { ok: false, message: `Supabase pull failed (${res.status}): ${text.slice(0, 160)}` };
      }
      const rows: unknown = await res.json();
      if (!Array.isArray(rows) || rows.length === 0) {
        return { ok: false, message: 'No remote snapshot found for this workspace key.' };
      }
      const firstRow = rows[0];
      rawData = isRecord(firstRow) ? firstRow.payload : undefined;
    } else {
      const res = await fetch(normalizeBaseUrl(config.endpointUrl), {
        method: 'GET',
        headers: buildCustomHeaders(config),
      });
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        return { ok: false, message: `Pull failed (${res.status}): ${text.slice(0, 160)}` };
      }
      const json: unknown = await res.json();
      rawData = isRecord(json) && 'payload' in json ? json.payload : json;
    }

    if (!isPersonaOSExportPayload(rawData)) {
      return {
        ok: false,
        message: 'Remote snapshot failed Persona OS schema validation.',
      };
    }

    return {
      ok: true,
      message: `Pulled "${rawData.persona.name}" (v${rawData.schemaVersion}).`,
      payload: rawData,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Network error while pulling snapshot.',
    };
  }
}

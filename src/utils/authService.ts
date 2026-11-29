import type { AuthUser } from '../types/models';
import { isRecord } from './exportImport/validators';

export interface AuthSessionState {
  authenticated: boolean;
  user: AuthUser | null;
  sessionRevoked: boolean;
  oauthConfigured: boolean;
  workerAvailable: boolean;
}

function parseAuthUser(raw: unknown): AuthUser | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.id !== 'string' || typeof raw.email !== 'string' || typeof raw.name !== 'string') {
    return null;
  }
  return {
    id: raw.id,
    email: raw.email,
    name: raw.name,
    avatarUrl: typeof raw.avatarUrl === 'string' ? raw.avatarUrl : null,
    plan: raw.plan === 'pro' ? 'pro' : 'free',
  };
}

export async function fetchAuthSession(): Promise<AuthSessionState> {
  try {
    const res = await fetch('/api/auth/me', {
      method: 'GET',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    });

    const contentType = res.headers.get('Content-Type') ?? '';
    if (res.status === 404 || !contentType.includes('application/json')) {
      return {
        authenticated: false,
        user: null,
        sessionRevoked: false,
        oauthConfigured: false,
        workerAvailable: false,
      };
    }

    const data: unknown = await res.json().catch(() => null);
    if (!isRecord(data)) {
      return {
        authenticated: false,
        user: null,
        sessionRevoked: false,
        oauthConfigured: false,
        workerAvailable: true,
      };
    }

    const user = parseAuthUser(data.user);
    return {
      authenticated: Boolean(data.authenticated && user),
      user,
      sessionRevoked: Boolean(data.sessionRevoked),
      oauthConfigured: Boolean(data.oauthConfigured),
      workerAvailable: true,
    };
  } catch {
    return {
      authenticated: false,
      user: null,
      sessionRevoked: false,
      oauthConfigured: false,
      workerAvailable: false,
    };
  }
}

export async function logoutAuthSession(): Promise<void> {
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'same-origin',
    });
  } catch {
    // ignore network errors on logout
  }
}

export function startGoogleSignIn(): void {
  window.location.assign('/api/auth/google');
}

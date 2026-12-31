// Account store backed by the app server, so the same username/password works on any device
// that can reach the server (same LAN, or wherever it is deployed). Only the active session
// (mode + username, never the password) is cached locally so a reload keeps you signed in.

export type AuthMode = 'guest' | 'account';

export interface AuthRecord {
  mode: AuthMode;
  username: string;
}

const SESSION_KEY = 'islamic_video_maker_session_v1';

export function getAuthRecord(): AuthRecord | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthRecord;
    if (parsed && (parsed.mode === 'guest' || parsed.mode === 'account')) return parsed;
    return null;
  } catch {
    return null;
  }
}

export function setAuthRecord(record: AuthRecord | null): void {
  try {
    if (record) localStorage.setItem(SESSION_KEY, JSON.stringify(record));
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore.
  }
}

export type AuthResult =
  | { ok: true; username: string }
  | { ok: false; error: 'short' | 'exists' | 'wrong' | 'network' };

async function postAccount(
  path: string,
  username: string,
  password: string
): Promise<AuthResult> {
  const name = username.trim();
  if (name.length < 2 || password.length < 4) return { ok: false, error: 'short' };
  try {
    const resp = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: name, password }),
    });
    if (resp.ok) {
      const data = (await resp.json().catch(() => ({}))) as { username?: string };
      const resolved = (data.username || name).trim();
      setAuthRecord({ mode: 'account', username: resolved });
      return { ok: true, username: resolved };
    }
    if (resp.status === 409) return { ok: false, error: 'exists' };
    if (resp.status === 401) return { ok: false, error: 'wrong' };
    if (resp.status === 400) return { ok: false, error: 'short' };
    return { ok: false, error: 'network' };
  } catch {
    return { ok: false, error: 'network' };
  }
}

export function createAccount(username: string, password: string): Promise<AuthResult> {
  return postAccount('/api/account/signup', username, password);
}

export function login(username: string, password: string): Promise<AuthResult> {
  return postAccount('/api/account/login', username, password);
}

export function continueAsGuest(): void {
  setAuthRecord({ mode: 'guest', username: '' });
}

export function logout(): void {
  setAuthRecord(null);
}

// Accounts live in Supabase Auth (email + password) whenever VITE_SUPABASE_URL and
// VITE_SUPABASE_ANON_KEY are set, so the same login works from any device or browser.
// Without them the app falls back to the old server-side accounts (/api/account/*).
// Only the active session (mode + username, never the password) is cached locally so a reload
// keeps you signed in. In cloud mode `username` is the lower-cased email, which is unique and
// therefore safe to use as the per-account library scope.

export type AuthMode = 'guest' | 'account';

export interface AuthRecord {
  mode: AuthMode;
  username: string;
}

const SESSION_KEY = 'islamic_video_maker_session_v1';

const SUPABASE_URL = String(import.meta.env.VITE_SUPABASE_URL || '')
  .trim()
  .replace(/\/+$/, '');
// The anon key is public by design; never put the service_role key in a VITE_ variable.
const SUPABASE_ANON_KEY = String(import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const isCloudAuthEnabled = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Supabase's default minimum; a server-side stricter setting is still reported as 'weak'.
const CLOUD_MIN_PASSWORD = 6;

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

export type AuthError =
  | 'short'
  | 'exists'
  | 'wrong'
  | 'network'
  | 'email'
  | 'weak'
  | 'unconfirmed'
  | 'rate';

export type AuthResult =
  | { ok: true; username: string; needsConfirmation?: boolean }
  | { ok: false; error: AuthError };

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

interface SupabaseAuthBody {
  access_token?: string;
  user?: { email?: string; identities?: unknown[] };
  // A signup that needs email confirmation returns the user object at the top level.
  email?: string;
  identities?: unknown[];
  error_code?: string;
  code?: string | number;
  msg?: string;
  message?: string;
  error?: string;
  error_description?: string;
}

function mapSupabaseError(status: number, body: SupabaseAuthBody): AuthError {
  const code = String(body.error_code || (typeof body.code === 'string' ? body.code : '') || '');
  const text = String(body.msg || body.message || body.error_description || body.error || '');
  if (code === 'user_already_exists' || code === 'email_exists') return 'exists';
  if (code === 'weak_password') return 'weak';
  if (code === 'invalid_credentials') return 'wrong';
  if (code === 'email_not_confirmed') return 'unconfirmed';
  if (status === 429 || code.startsWith('over_')) return 'rate';
  if (code === 'email_address_invalid' || code === 'validation_failed') return 'email';
  if (/already (registered|exists)/i.test(text)) return 'exists';
  if (/invalid login credentials/i.test(text)) return 'wrong';
  if (/email not confirmed/i.test(text)) return 'unconfirmed';
  if (/password/i.test(text) && status === 422) return 'weak';
  if (/email/i.test(text) && status === 422) return 'email';
  return 'network';
}

async function postSupabase(
  path: 'signup' | 'token?grant_type=password',
  email: string,
  password: string
): Promise<AuthResult> {
  const address = email.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(address)) return { ok: false, error: 'email' };
  if (password.length < CLOUD_MIN_PASSWORD) return { ok: false, error: 'weak' };
  try {
    const resp = await fetch(`${SUPABASE_URL}/auth/v1/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: SUPABASE_ANON_KEY },
      body: JSON.stringify({ email: address, password }),
    });
    const body = (await resp.json().catch(() => ({}))) as SupabaseAuthBody;
    if (!resp.ok) return { ok: false, error: mapSupabaseError(resp.status, body) };

    if (path === 'signup') {
      // With "Confirm email" on, an address that is already registered comes back as a 200
      // with an empty identities list instead of an error.
      const identities = body.user?.identities ?? body.identities;
      if (Array.isArray(identities) && identities.length === 0) {
        return { ok: false, error: 'exists' };
      }
      // No session yet: the user must click the link Supabase emailed them.
      if (!body.access_token) return { ok: true, username: address, needsConfirmation: true };
    }

    const resolved = (body.user?.email || body.email || address).trim().toLowerCase();
    setAuthRecord({ mode: 'account', username: resolved });
    return { ok: true, username: resolved };
  } catch {
    return { ok: false, error: 'network' };
  }
}

export function createAccount(username: string, password: string): Promise<AuthResult> {
  if (isCloudAuthEnabled) return postSupabase('signup', username, password);
  return postAccount('/api/account/signup', username, password);
}

export function login(username: string, password: string): Promise<AuthResult> {
  if (isCloudAuthEnabled) return postSupabase('token?grant_type=password', username, password);
  return postAccount('/api/account/login', username, password);
}

export function continueAsGuest(): void {
  setAuthRecord({ mode: 'guest', username: '' });
}

export function logout(): void {
  setAuthRecord(null);
}

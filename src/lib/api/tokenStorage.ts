import { STORAGE_KEYS } from '@/constants';
import {
  clearSessions,
  findSession,
  getActiveSession,
  getActiveSessionEmail,
  readSessions,
  upsertSession,
} from '@/lib/accounts/sessionVault';

let inMemoryToken: string | null = null;

export const TOKEN_STORAGE_KEYS = [
  STORAGE_KEYS.AUTH_TOKEN,
  'accesstoken',
  'access_token',
  'token',
  'jwt',
] as const;

export const TOKEN_COOKIE_NAMES = [
  'accesstoken',
  'access_token',
  'token',
  'airsend_access_token',
  'jwt',
] as const;

/**
 * Retrieves a cookie value by name in a browser environment.
 */
export function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const cookies = document.cookie.split(';');
  for (let i = 0; i < cookies.length; i++) {
    const c = cookies[i].trim();
    const eqIdx = c.indexOf('=');
    if (eqIdx !== -1) {
      const key = c.substring(0, eqIdx).trim();
      if (key === name) {
        const val = c.substring(eqIdx + 1).trim();
        try {
          return decodeURIComponent(val);
        } catch {
          return val;
        }
      }
    }
  }
  return null;
}

/**
 * Sets a cookie with standard Lax same-site attribute and 30-day default expiration.
 */
export function setCookie(name: string, value: string, days = 30): void {
  if (typeof document === 'undefined') return;
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
}

/**
 * Robustly clears a cookie across all common paths and domain scopes.
 */
export function clearCookie(name: string): void {
  if (typeof document === 'undefined') return;

  const pastDate = 'Thu, 01 Jan 1970 00:00:00 GMT';
  const paths = ['/', '/login', '/mail', ''];
  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  const domains = ['', host, `.${host}`];

  for (const path of paths) {
    const pathAttr = path ? `path=${path}; ` : '';
    document.cookie = `${name}=; expires=${pastDate}; ${pathAttr}SameSite=Lax;`;
    document.cookie = `${name}=; expires=${pastDate}; ${pathAttr}`;
    for (const domain of domains) {
      if (domain) {
        document.cookie = `${name}=; expires=${pastDate}; ${pathAttr}domain=${domain}; SameSite=Lax;`;
        document.cookie = `${name}=; expires=${pastDate}; ${pathAttr}domain=${domain};`;
      }
    }
  }
}

/**
 * Checks whether this tab has an auth token (its account session, or a legacy token).
 */
export function hasAuthToken(): boolean {
  return Boolean(getAuthToken());
}

function findLegacyToken(): string | null {
  try {
    for (const key of TOKEN_STORAGE_KEYS) {
      const stored = localStorage.getItem(key);
      if (stored) return stored;
    }
  } catch {}
  for (const name of TOKEN_COOKIE_NAMES) {
    const cookieVal = getCookie(name);
    if (cookieVal) return cookieVal;
  }
  return null;
}

function clearLegacyToken(): void {
  try {
    for (const key of TOKEN_STORAGE_KEYS) localStorage.removeItem(key);
  } catch {}
  for (const name of TOKEN_COOKIE_NAMES) clearCookie(name);
}

/**
 * The token of the account this tab works in (see `sessionVault`). A token
 * left by an older version (single localStorage key or cookie) is moved into
 * the session vault the first time it is read.
 */
export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return inMemoryToken;
  if (readSessions().length > 0) return getActiveSession()?.token ?? null;

  const legacy = findLegacyToken();
  if (legacy && upsertSession(legacy)) {
    clearLegacyToken();
    inMemoryToken = null;
    return legacy;
  }
  if (legacy) inMemoryToken = legacy;
  return inMemoryToken;
}

/** Address of the account this tab works in (moving a legacy token into the vault first). */
export function currentSessionEmail(): string | null {
  getAuthToken();
  return getActiveSessionEmail();
}

/** The token of a signed-in account other than (or equal to) the active one. */
export function getTokenForAccount(ref: { email?: string | null; accountId?: string | null }): string | null {
  return findSession(ref)?.token ?? null;
}

/**
 * Stores the token of a mailbox that just signed in. It is added next to the
 * sessions already held (adding an account no longer replaces the session)
 * and becomes the account this tab works in.
 */
export function setAuthToken(token: string): void {
  if (typeof window === 'undefined') {
    inMemoryToken = token;
    return;
  }
  // Keep a session left by an older version: it is one of the signed-in accounts too.
  if (readSessions().length === 0) getAuthToken();
  if (upsertSession(token)) {
    inMemoryToken = null;
    return;
  }
  // A token without a mailbox address cannot be keyed; keep it the old way.
  inMemoryToken = token;
  try {
    localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, token);
  } catch {}
}

/**
 * Signs every account out locally: all sessions, legacy keys and cookies.
 */
export function clearAuthToken(): void {
  inMemoryToken = null;
  if (typeof window === 'undefined') return;
  clearSessions();
  clearLegacyToken();
}

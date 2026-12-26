/**
 * One imap-api session (JWT) per signed-in mailbox.
 *
 * Sessions live in localStorage, the same place the single token lived
 * before, so every tab shares them. Which session a tab uses is decided once
 * per page load (from /mail/u/N, else the tab's last choice) and kept in
 * memory plus sessionStorage, so two tabs can work in two accounts at once.
 */

export interface AccountSession {
  /** Lower-cased mailbox address; the session's key. */
  email: string;
  /** `acc-<id>` as imap-api reports accounts, when known. */
  accountId: string;
  displayName: string;
  token: string;
  /** The server rejected this token: the user has to sign in again. */
  needsSignIn: boolean;
  addedAt: number;
}

const VAULT_KEY = 'airsend_account_sessions';
const TAB_ACTIVE_KEY = 'airsend_active_session';
const LAST_ACTIVE_KEY = 'airsend_last_active_session';

/** Fired on window in this tab whenever the vault changes. */
export const SESSION_VAULT_EVENT = 'airsend:account-sessions:changed';
export const SESSION_VAULT_STORAGE_KEY = VAULT_KEY;

let tabActive: string | null = null;

const isBrowser = () => typeof window !== 'undefined';
const normalize = (email: string | null | undefined) => (email ?? '').trim().toLowerCase();

interface TokenClaims {
  email?: string;
  mid?: string | number;
  display_name?: string;
}

/** Reads the payload of a JWT without verifying it (the server does that). */
export function decodeTokenClaims(token: string): TokenClaims | null {
  const part = token.split('.')[1];
  if (!part || typeof atob !== 'function') return null;
  try {
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
    const claims = JSON.parse(new TextDecoder().decode(bytes));
    return claims && typeof claims === 'object' ? (claims as TokenClaims) : null;
  } catch {
    return null;
  }
}

function isSession(value: unknown): value is AccountSession {
  const s = value as AccountSession;
  return Boolean(s && typeof s.email === 'string' && s.email && typeof s.token === 'string' && s.token);
}

export function readSessions(): AccountSession[] {
  if (!isBrowser()) return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(VAULT_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter(isSession) : [];
  } catch {
    return [];
  }
}

function writeSessions(list: AccountSession[]): void {
  if (!isBrowser()) return;
  try {
    if (list.length) localStorage.setItem(VAULT_KEY, JSON.stringify(list));
    else localStorage.removeItem(VAULT_KEY);
  } catch {}
  window.dispatchEvent(new CustomEvent(SESSION_VAULT_EVENT));
}

function remember(email: string): void {
  tabActive = email;
  try {
    sessionStorage.setItem(TAB_ACTIVE_KEY, email);
    localStorage.setItem(LAST_ACTIVE_KEY, email);
  } catch {}
}

/** Makes this tab use the session of `email` from now on. */
export function setActiveSession(email: string): void {
  const key = normalize(email);
  if (key && readSessions().some((s) => s.email === key)) remember(key);
}

function pickInitial(list: AccountSession[]): string {
  const has = (email: string | null) => Boolean(email && list.some((s) => s.email === email));
  const route = window.location.pathname.match(/^\/mail\/u\/(\d+)/);
  const fromRoute = route ? list[Number(route[1])]?.email : undefined;
  if (fromRoute) return fromRoute;
  try {
    const tab = sessionStorage.getItem(TAB_ACTIVE_KEY);
    if (tab && has(tab)) return tab;
    const last = localStorage.getItem(LAST_ACTIVE_KEY);
    if (last && has(last)) return last;
  } catch {}
  return list[0].email;
}

/**
 * The address of the session this tab uses, or null when there is none.
 * Null also when the tab's session was signed out elsewhere: the tab must
 * reload rather than quietly continue as another account.
 */
export function getActiveSessionEmail(): string | null {
  if (!isBrowser()) return null;
  const list = readSessions();
  if (tabActive) return list.some((s) => s.email === tabActive) ? tabActive : null;
  if (!list.length) return null;
  const picked = pickInitial(list);
  remember(picked);
  return picked;
}

export function getActiveSession(): AccountSession | null {
  const email = getActiveSessionEmail();
  return email ? readSessions().find((s) => s.email === email) ?? null : null;
}

/** True when this tab had a session that has since been removed. */
export function activeSessionLost(): boolean {
  return Boolean(tabActive) && !readSessions().some((s) => s.email === tabActive);
}

export function findSession(ref: { email?: string | null; accountId?: string | null }): AccountSession | null {
  const email = normalize(ref.email);
  return (
    readSessions().find((s) => (email && s.email === email) || (ref.accountId && s.accountId === ref.accountId)) ??
    null
  );
}

/** Adds or refreshes the session a token belongs to. Returns null for tokens without an address. */
export function upsertSession(token: string, options: { activate?: boolean } = {}): AccountSession | null {
  const claims = decodeTokenClaims(token);
  const email = normalize(claims?.email);
  if (!email) return null;
  const list = readSessions();
  const index = list.findIndex((s) => s.email === email);
  const previous = index >= 0 ? list[index] : undefined;
  const session: AccountSession = {
    email,
    accountId: claims?.mid !== undefined ? `acc-${claims.mid}` : previous?.accountId ?? '',
    displayName: claims?.display_name || previous?.displayName || email,
    token,
    needsSignIn: false,
    addedAt: previous?.addedAt ?? Date.now(),
  };
  if (index >= 0) list[index] = session;
  else list.push(session);
  writeSessions(list);
  if (options.activate !== false) remember(email);
  return session;
}

export function updateSessionMeta(email: string, meta: { accountId?: string; displayName?: string }): void {
  const key = normalize(email);
  const list = readSessions();
  const session = list.find((s) => s.email === key);
  if (!session) return;
  const accountId = meta.accountId || session.accountId;
  const displayName = meta.displayName || session.displayName;
  if (accountId === session.accountId && displayName === session.displayName) return;
  Object.assign(session, { accountId, displayName });
  writeSessions(list);
}

/** Marks the session that sent `token` as needing a new sign-in. */
export function markNeedsSignIn(token: string): AccountSession | null {
  const list = readSessions();
  const session = list.find((s) => s.token === token);
  if (!session) return null;
  if (!session.needsSignIn) {
    session.needsSignIn = true;
    writeSessions(list);
  }
  return session;
}

export function removeSession(email: string): void {
  const key = normalize(email);
  writeSessions(readSessions().filter((s) => s.email !== key));
}

export function clearSessions(): void {
  tabActive = null;
  if (!isBrowser()) return;
  try {
    sessionStorage.removeItem(TAB_ACTIVE_KEY);
    localStorage.removeItem(LAST_ACTIVE_KEY);
  } catch {}
  writeSessions([]);
}

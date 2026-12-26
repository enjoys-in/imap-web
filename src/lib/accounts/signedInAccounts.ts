import type { Account } from '@/types';
import { apiClient } from '@/lib/api/client';
import { getCachedAccounts, replaceCachedAccounts } from '@/lib/idb/mailCacheFolders';
import { readSessions, updateSessionMeta, type AccountSession } from './sessionVault';

const sameEmail = (a: string | undefined, b: string | undefined) =>
  Boolean(a && b && a.trim().toLowerCase() === b.trim().toLowerCase());

/** What we know about an account whose details could not be fetched. */
function placeholder(session: AccountSession): Account {
  return {
    id: session.accountId || session.email,
    displayName: session.displayName || session.email,
    email: session.email,
    userName: session.email,
    imapHost: '',
    imapPort: 0,
    imapSecurity: 'SslOnConnect',
    smtpHost: '',
    smtpPort: 0,
    smtpSecurity: 'StartTls',
  };
}

function listFrom(data: unknown): Account[] {
  const d = data as { result?: unknown; accounts?: unknown } | unknown[] | null;
  if (Array.isArray(d)) return d as Account[];
  if (d && Array.isArray(d.result)) return d.result as Account[];
  const nested = (d as { result?: { accounts?: unknown } } | null)?.result?.accounts ?? (d as { accounts?: unknown } | null)?.accounts;
  return Array.isArray(nested) ? (nested as Account[]) : [];
}

interface Fetched {
  /** Details as the server (or the last cache) reports them; stored in IndexedDB. */
  account: Account;
  expired: boolean;
}

const isExpired = (email: string) => Boolean(readSessions().find((s) => s.email === email)?.needsSignIn);

/** GET /accounts with one session's token: imap-api answers with that mailbox only. */
async function fetchAccount(session: AccountSession, cached: Account | undefined): Promise<Fetched> {
  const fallback = cached ?? placeholder(session);
  if (session.needsSignIn) return { account: fallback, expired: true };
  try {
    const data = await apiClient.get<unknown>('/accounts', { token: session.token });
    const list = listFrom(data);
    const account = list.find((a) => sameEmail(a.email, session.email)) ?? list[0];
    if (!account) return { account: fallback, expired: false };
    updateSessionMeta(session.email, { accountId: account.id, displayName: account.displayName });
    return { account, expired: false };
  } catch {
    // A 401 has marked the session by now; anything else keeps the last known details.
    return { account: fallback, expired: isExpired(session.email) };
  }
}

const withExpiry = (account: Account, expired: boolean): Account =>
  expired ? { ...account, requiresSignIn: true } : account;

/**
 * Every signed-in account, in session order: index N is /mail/u/N.
 * Served from the IndexedDB copy unless `refresh` is set or an account is
 * missing from it; accounts that need a new sign-in carry `requiresSignIn`.
 */
export async function loadSignedInAccounts(options: { refresh?: boolean } = {}): Promise<Account[]> {
  const sessions = readSessions();
  if (sessions.length === 0) return [];
  const cached = await getCachedAccounts();
  const cachedFor = (s: AccountSession) => cached.find((a) => sameEmail(a.email, s.email));

  if (!options.refresh && sessions.every((s) => cachedFor(s))) {
    return sessions.map((s) => withExpiry(cachedFor(s) as Account, s.needsSignIn));
  }

  const fetched = await Promise.all(sessions.map((s) => fetchAccount(s, cachedFor(s))));
  await replaceCachedAccounts(fetched.map((f) => f.account));
  return fetched.map((f) => withExpiry(f.account, f.expired));
}

/** Position of an account in the signed-in list (its /mail/u/N index), or -1. */
export function sessionIndexOf(email: string | null | undefined): number {
  return readSessions().findIndex((s) => sameEmail(s.email, email ?? undefined));
}

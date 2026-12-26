import { apiClient } from '@/lib/api/client';
import { getCachedAccounts, replaceCachedAccounts } from '@/lib/idb/mailCacheFolders';
import { findSession, readSessions, removeSession } from './sessionVault';

/**
 * Signs one mailbox out: imap-api drops its connection, the browser forgets
 * its token and its cached account details. Other accounts stay signed in.
 */
export async function signOutSession(email: string): Promise<void> {
  const session = findSession({ email });
  if (!session) return;
  await apiClient.post('/logout', undefined, { token: session.token }).catch(() => undefined);
  removeSession(session.email);
  const cached = await getCachedAccounts();
  const rest = cached.filter((a) => a.email.trim().toLowerCase() !== session.email);
  if (rest.length !== cached.length) await replaceCachedAccounts(rest);
}

/**
 * Tells imap-api to sign every held session out, then clears its httpOnly
 * cookie (only a request that sends cookies can clear it). The caller clears
 * the local tokens afterwards.
 */
export async function signOutAllSessions(): Promise<void> {
  const sessions = readSessions();
  if (sessions.length === 0) {
    await apiClient.post('/logout');
    return;
  }
  await Promise.all(
    sessions.map((s) => apiClient.post('/logout', undefined, { token: s.token }).catch(() => undefined))
  );
  await apiClient.post('/logout', undefined, { skipAuth: true }).catch(() => undefined);
}

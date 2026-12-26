import { getAccountMailPath } from '@/lib/accountRouter';
import { getActiveSession, getActiveSessionEmail, readSessions, setActiveSession } from './sessionVault';

/** Index of the first signed-in account whose session still works, or -1. */
export function firstWorkingSessionIndex(): number {
  return readSessions().findIndex((s) => !s.needsSignIn);
}

/**
 * Opens the mailbox of the account at /mail/u/`index`. Switching account is a
 * full page load: the live-sync stream, folder and settings stores, query
 * caches and push state all start again with that account's token, so
 * nothing from the previous account can leak into it.
 *
 * `hashPath` is the part after `#`, e.g. `inbox` or `inbox/msg-42`.
 */
export function openAccountMailbox(index: number, hashPath = 'inbox'): void {
  const session = readSessions()[index];
  if (!session || typeof window === 'undefined') return;
  setActiveSession(session.email);
  const [folder, mailId] = hashPath.replace(/^#/, '').split('/');
  const target = new URL(getAccountMailPath(index, folder || 'inbox', mailId || null), window.location.href);
  const samePage = target.pathname.replace(/\/$/, '') === window.location.pathname.replace(/\/$/, '');
  if (samePage) {
    // Only the hash would change, which the browser does without a reload.
    window.history.replaceState(null, '', target.pathname + target.hash);
    window.location.reload();
    return;
  }
  window.location.assign(target.href);
}

/** Opens the first account that still works; false when none does. */
export function openWorkingAccount(): boolean {
  const index = firstWorkingSessionIndex();
  if (index < 0) return false;
  openAccountMailbox(index);
  return true;
}

/**
 * After the active account failed to load: when its session expired and
 * another account still works, open that one and return true. A failure for
 * any other reason (server down, offline) returns false, so the caller does
 * not bounce between accounts.
 */
export function recoverFromExpiredSession(): boolean {
  if (!getActiveSession()?.needsSignIn) return false;
  return openWorkingAccount();
}

/** The /mail/u/N index of the account this tab works in (0 when unknown). */
export function activeSessionIndex(): number {
  const email = getActiveSessionEmail();
  return Math.max(0, readSessions().findIndex((s) => s.email === email));
}

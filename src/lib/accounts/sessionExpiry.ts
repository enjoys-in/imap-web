import { APP_EVENTS, dispatchAppEvent } from '@/constants';
import { markNeedsSignIn, readSessions } from './sessionVault';

/** Fired on window when one account's session expired while others still work. */
export const ACCOUNT_SESSION_EXPIRED_EVENT = 'airsend:account-session:expired';

export interface AccountSessionExpiredDetail {
  email: string;
}

/**
 * Handles a 401 from imap-api. Only the account whose token was rejected is
 * marked "Sign in again"; the app-wide sign-out (APP_EVENTS.UNAUTHORIZED)
 * happens only when no signed-in account is left working.
 */
export function reportUnauthorized(sentToken: string | null): void {
  if (typeof window === 'undefined') return;
  if (!sentToken) {
    // Cookie-only (pre-vault) sessions still sign out as before. With sessions
    // held, a request without a token means this tab lost its account and is
    // about to reload; that is not a reason to sign the others out.
    if (readSessions().length === 0) dispatchAppEvent(APP_EVENTS.UNAUTHORIZED, { status: 401 });
    return;
  }
  const session = markNeedsSignIn(sentToken);
  const working = readSessions().filter((s) => !s.needsSignIn);
  if (!session || working.length === 0) {
    dispatchAppEvent(APP_EVENTS.UNAUTHORIZED, { status: 401 });
    return;
  }
  window.dispatchEvent(
    new CustomEvent<AccountSessionExpiredDetail>(ACCOUNT_SESSION_EXPIRED_EVENT, { detail: { email: session.email } })
  );
}

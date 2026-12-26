export interface OpenMailSessionData {
  userIndex: number;
  folderId: string;
  folderSlug: string;
  mailId: string | null;
  hash: string;
  timestamp: number;
}

const SESSION_PREFIX = 'airsend_open_mail_';
const LAST_ROUTE_KEY = 'airsend_last_mail_route';
/** Survives closing the tab, for Settings > Start up > "Continue where you left off". */
const LAST_APP_ROUTE_KEY = 'airsend_last_app_route';

/** Remembers the last mail/calendar/etc. location; settings and login pages are not kept. */
export function saveLastAppRoute(route: string): void {
  if (typeof window === 'undefined' || /^\/(settings|login)(\/|$|#|\?)/.test(route)) return;
  try {
    window.localStorage.setItem(LAST_APP_ROUTE_KEY, route);
  } catch {
    // Storage disabled: startup falls back to the Inbox.
  }
}

export function getLastAppRoute(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(LAST_APP_ROUTE_KEY);
  } catch {
    return null;
  }
}

export function saveOpenMailSession(
  userIndex: number | string,
  folderId: string,
  folderSlug: string,
  mailId: string | null
): void {
  if (typeof window === 'undefined') return;
  try {
    const idx = typeof userIndex === 'string' ? parseInt(userIndex, 10) || 0 : userIndex;
    const cleanHash = mailId ? `#${folderSlug}/${mailId}` : `#${folderSlug}`;
    const payload: OpenMailSessionData = {
      userIndex: idx,
      folderId,
      folderSlug,
      mailId,
      hash: cleanHash,
      timestamp: Date.now(),
    };
    window.sessionStorage.setItem(`${SESSION_PREFIX}${idx}`, JSON.stringify(payload));
    window.sessionStorage.setItem(LAST_ROUTE_KEY, `/mail/u/${idx}${cleanHash}`);
    saveLastAppRoute(`/mail/u/${idx}${cleanHash}`);
  } catch {
    // Fallback if sessionStorage is restricted
  }
}

export function getOpenMailSession(userIndex: number | string): OpenMailSessionData | null {
  if (typeof window === 'undefined') return null;
  try {
    const idx = typeof userIndex === 'string' ? parseInt(userIndex, 10) || 0 : userIndex;
    const raw = window.sessionStorage.getItem(`${SESSION_PREFIX}${idx}`);
    if (!raw) return null;
    return JSON.parse(raw) as OpenMailSessionData;
  } catch {
    return null;
  }
}

export function getLastMailRoute(): string {
  if (typeof window === 'undefined') return '/mail/u/0#inbox';
  try {
    return window.sessionStorage.getItem(LAST_ROUTE_KEY) || '/mail/u/0#inbox';
  } catch {
    return '/mail/u/0#inbox';
  }
}

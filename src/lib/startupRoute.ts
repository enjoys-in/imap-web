import { ROUTES } from '@/constants';

/**
 * Settings > Start up > "Open on startup": where a fresh launch lands.
 */

export type StartupFolder = 'inbox' | 'last_opened' | 'calendar';

/** Landing on the app's default page (/, /mail, or the Inbox) rather than a deep link. */
export function isDefaultEntry(pathname: string, hash: string): boolean {
  if (pathname === '/' || pathname === '/mail') return true;
  return /^\/mail\/u\/\d+\/?$/.test(pathname) && (hash === '' || hash === '#' || hash === '#inbox');
}

/** The route to open instead of the Inbox, or null to stay. */
export function resolveStartupRoute(folder: StartupFolder, lastRoute: string | null): string | null {
  if (folder === 'calendar') return ROUTES.CALENDAR;
  if (folder === 'last_opened' && lastRoute && lastRoute !== ROUTES.INBOX && lastRoute.startsWith('/')) {
    return lastRoute;
  }
  return null;
}

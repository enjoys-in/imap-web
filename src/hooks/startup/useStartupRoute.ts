'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { getLastAppRoute, saveLastAppRoute } from '@/lib/storage/mailSessionStorage';
import { isDefaultEntry, resolveStartupRoute } from '@/lib/startupRoute';

/** Set once per tab, so reloads and in-app navigation are never redirected. */
const STARTUP_DONE_KEY = 'airsend_startup_applied';

function takeStartupTurn(): boolean {
  try {
    if (window.sessionStorage.getItem(STARTUP_DONE_KEY)) return false;
    window.sessionStorage.setItem(STARTUP_DONE_KEY, '1');
    return true;
  } catch {
    return false;
  }
}

/**
 * Settings > Start up > "Open on startup". On the first load of a tab that
 * lands on the default Inbox, opens the Calendar or the last place visited.
 * Also records the current location for "Continue where you left off".
 */
export function useStartupRoute(enabled: boolean): void {
  const router = useRouter();
  const pathname = usePathname();
  // Read before this visit overwrites it.
  const [previousRoute] = useState(getLastAppRoute);
  const decided = useRef(false);

  useEffect(() => {
    if (!enabled || decided.current) return;
    decided.current = true;
    if (!takeStartupTurn() || !isDefaultEntry(window.location.pathname, window.location.hash)) return;

    const target = resolveStartupRoute(useGeneralSettingsStore.getState().startupFolder, previousRoute);
    if (!target) return;
    const [targetPath, targetHash = ''] = target.split('#');
    if (targetPath === window.location.pathname) {
      if (targetHash) window.location.hash = targetHash;
    } else {
      router.replace(target);
    }
  }, [enabled, previousRoute, router]);

  // Mail pages save their own folder/message hash (mailSessionStorage); other sections save here.
  useEffect(() => {
    if (!enabled || pathname.startsWith('/mail')) return;
    saveLastAppRoute(pathname);
  }, [enabled, pathname]);
}

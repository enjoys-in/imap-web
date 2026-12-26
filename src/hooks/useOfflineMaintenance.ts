'use client';

import { useEffect } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { runOfflineMaintenance } from '@/lib/offline/offlineMaintenance';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';

const STARTUP_DELAY_MS = 20_000;
const INTERVAL_MS = 6 * 60 * 60 * 1000;

/**
 * Keeps the device cache within Settings → Offline: runs shortly after start
 * (so it never races the first folder load), whenever those settings change,
 * and every six hours.
 */
export function useOfflineMaintenance(isAuthenticated: boolean): void {
  const policyKey = useGeneralSettingsStore(
    useShallow((s) => [
      s.allowOfflineAccess,
      s.offlineAccount,
      s.offlineFoldersToSave,
      s.offlineDaysToSave,
      s.offlineIncludeAttachments,
    ])
  ).join('|');

  useEffect(() => {
    if (!isAuthenticated) return;
    const run = () => void runOfflineMaintenance().catch(() => undefined);
    const first = window.setTimeout(run, STARTUP_DELAY_MS);
    const every = window.setInterval(run, INTERVAL_MS);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(every);
    };
  }, [isAuthenticated, policyKey]);
}

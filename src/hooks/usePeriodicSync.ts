'use client';

import { useEffect, useRef } from 'react';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';

const MINUTE_MS = 60_000;

interface PeriodicSyncOptions {
  enabled: boolean;
  /** 0: only when the app opens. */
  minutes: number;
  /** Last successful sync (ms), or null. */
  lastSyncedAt: () => number | null;
  run: () => void;
  /** Extra condition, e.g. the account has a calendar. */
  canRun?: () => boolean;
}

/** Hidden tabs sync only with "Sync in the background" on (Settings > Offline). */
function mayRunNow(): boolean {
  if (!navigator.onLine) return false;
  const hidden = document.visibilityState === 'hidden';
  return !hidden || useGeneralSettingsStore.getState().offlineBackgroundSync !== false;
}

/**
 * Runs `run` when the app opens, then every `minutes` while it stays open,
 * catching up when the tab comes back into view or the browser back online.
 */
export function usePeriodicSync({ enabled, minutes, lastSyncedAt, run, canRun }: PeriodicSyncOptions) {
  const lastAttempt = useRef(0);
  const latest = useRef({ lastSyncedAt, run, canRun });
  useEffect(() => {
    latest.current = { lastSyncedAt, run, canRun };
  });

  useEffect(() => {
    if (!enabled) return;
    lastAttempt.current = Date.now();
    latest.current.run();
  }, [enabled]);

  useEffect(() => {
    if (!enabled || minutes === 0) return;
    const interval = minutes * MINUTE_MS;
    let timer: ReturnType<typeof setTimeout>;

    const lastSync = () => Math.max(lastAttempt.current, latest.current.lastSyncedAt() ?? 0);

    const syncWhenDue = () => {
      clearTimeout(timer);
      const { run, canRun } = latest.current;
      if (Date.now() - lastSync() >= interval && mayRunNow() && (canRun?.() ?? true)) {
        lastAttempt.current = Date.now();
        run();
      }
      const untilDue = lastSync() + interval - Date.now();
      timer = setTimeout(syncWhenDue, untilDue > 0 ? untilDue : MINUTE_MS);
    };

    syncWhenDue();
    document.addEventListener('visibilitychange', syncWhenDue);
    window.addEventListener('online', syncWhenDue);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', syncWhenDue);
      window.removeEventListener('online', syncWhenDue);
    };
  }, [enabled, minutes]);
}

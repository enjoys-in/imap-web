'use client';

import { useEffect } from 'react';
import { useSyncManager } from '@/hooks/useSyncManager';
import { ensureAppWorker, setPeriodicSync, supportsServiceWorker } from '@/lib/offline/serviceWorkerBridge';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';

const isBackgroundSyncMessage = (data: unknown): boolean =>
  typeof data === 'object' && data !== null && (data as { type?: unknown }).type === 'airsend:background-sync';

/**
 * Settings → Offline: with offline access on, registers the service worker
 * that caches the app shell; with background sync on too, registers Periodic
 * Background Sync (installed apps) and syncs when the worker asks.
 */
export function useBackgroundSync(isAuthenticated: boolean): void {
  const offline = useGeneralSettingsStore((s) => s.allowOfflineAccess !== false);
  const background = useGeneralSettingsStore((s) => s.offlineBackgroundSync !== false);
  const { triggerAutoSync } = useSyncManager();

  useEffect(() => {
    if (!isAuthenticated || !supportsServiceWorker()) return;
    void (async () => {
      if (offline) await ensureAppWorker();
      await setPeriodicSync(offline && background);
    })().catch(() => undefined);
  }, [isAuthenticated, offline, background]);

  useEffect(() => {
    if (!isAuthenticated || !supportsServiceWorker()) return;
    const onMessage = (event: MessageEvent) => {
      if (isBackgroundSyncMessage(event.data) && useGeneralSettingsStore.getState().offlineBackgroundSync !== false) {
        void triggerAutoSync();
      }
    };
    navigator.serviceWorker.addEventListener('message', onMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onMessage);
  }, [isAuthenticated, triggerAutoSync]);
}

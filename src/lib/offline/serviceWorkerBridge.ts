export const APP_WORKER_URL = '/sw.js';
export const BACKGROUND_SYNC_TAG = 'airsend-mail-refresh';
export const WORKER_PREFS_CACHE = 'airsend-prefs';
const BACKGROUND_SYNC_INTERVAL_MS = 60 * 60 * 1000;

export type PeriodicSyncState = 'registered' | 'off' | 'unsupported' | 'not-permitted';

interface PeriodicSyncManager {
  register(tag: string, options?: { minInterval: number }): Promise<void>;
  unregister(tag: string): Promise<void>;
  getTags(): Promise<string[]>;
}

type RegistrationWithPeriodicSync = ServiceWorkerRegistration & { periodicSync?: PeriodicSyncManager };

export const supportsServiceWorker = () => typeof navigator !== 'undefined' && 'serviceWorker' in navigator;

export async function getAppWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!supportsServiceWorker()) return null;
  return (await navigator.serviceWorker.getRegistration('/')) ?? null;
}

/**
 * Registers the service worker that caches the app shell for offline use
 * (idempotent). Skipped in development, where its stale-while-revalidate
 * cache would serve outdated dev chunks.
 */
export async function ensureAppWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!supportsServiceWorker() || process.env.NODE_ENV !== 'production') return null;
  const existing = await getAppWorker();
  if (existing) return existing;
  try {
    return await navigator.serviceWorker.register(APP_WORKER_URL, { scope: '/', updateViaCache: 'none' });
  } catch {
    return null;
  }
}

async function periodicSyncPermitted(): Promise<boolean> {
  try {
    const status = await navigator.permissions.query({ name: 'periodic-background-sync' as PermissionName });
    return status.state === 'granted';
  } catch {
    return false;
  }
}

/**
 * Registers or removes Periodic Background Sync. Browsers only grant it to
 * installed apps, so 'not-permitted' is the usual answer in a normal tab.
 */
export async function setPeriodicSync(enabled: boolean): Promise<PeriodicSyncState> {
  const registration = (await getAppWorker()) as RegistrationWithPeriodicSync | null;
  const manager = registration?.periodicSync;
  if (!manager) return 'unsupported';
  try {
    if (!enabled) {
      await manager.unregister(BACKGROUND_SYNC_TAG);
      return 'off';
    }
    if (!(await periodicSyncPermitted())) return 'not-permitted';
    await manager.register(BACKGROUND_SYNC_TAG, { minInterval: BACKGROUND_SYNC_INTERVAL_MS });
    return 'registered';
  } catch {
    return 'not-permitted';
  }
}

/** Hands a preference to the service worker, which cannot read localStorage. */
export async function publishWorkerPref(key: string, value: unknown): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  try {
    const cache = await caches.open(WORKER_PREFS_CACHE);
    await cache.put(`/__airsend/prefs/${key}`, new Response(JSON.stringify(value), {
      headers: { 'Content-Type': 'application/json' },
    }));
  } catch {
    // Storage disabled: the worker falls back to its defaults.
  }
}

/** Whether Periodic Background Sync is currently registered for AirSend. */
export async function getPeriodicSyncState(): Promise<PeriodicSyncState> {
  const registration = (await getAppWorker()) as RegistrationWithPeriodicSync | null;
  const manager = registration?.periodicSync;
  if (!manager) return 'unsupported';
  try {
    return (await manager.getTags()).includes(BACKGROUND_SYNC_TAG) ? 'registered' : 'off';
  } catch {
    return 'not-permitted';
  }
}

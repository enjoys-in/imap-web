import { getMailCacheStats, type MailCacheStats } from '@/lib/idb/mailCacheMaintenance';
import { getAttachmentCacheStats, type AttachmentCacheStats } from './attachmentCache';
import { getAppWorker, getPeriodicSyncState, type PeriodicSyncState } from './serviceWorkerBridge';

export interface StorageOverview {
  /** Bytes used / available to this site (navigator.storage.estimate); null when unknown. */
  usage: number | null;
  quota: number | null;
  /** Whether the browser keeps this site's data under storage pressure. */
  persisted: boolean | null;
  mail: MailCacheStats;
  attachments: AttachmentCacheStats;
  offlineWorker: boolean;
  periodicSync: PeriodicSyncState;
}

async function estimate(): Promise<{ usage: number | null; quota: number | null; persisted: boolean | null }> {
  const storage = typeof navigator !== 'undefined' ? navigator.storage : undefined;
  if (!storage) return { usage: null, quota: null, persisted: null };
  const [est, persisted] = await Promise.all([
    storage.estimate?.().catch(() => null) ?? Promise.resolve(null),
    storage.persisted?.().catch(() => null) ?? Promise.resolve(null),
  ]);
  return { usage: est?.usage ?? null, quota: est?.quota ?? null, persisted };
}

export async function getStorageOverview(): Promise<StorageOverview> {
  const [space, mail, attachments, worker, periodicSync] = await Promise.all([
    estimate(),
    getMailCacheStats(),
    getAttachmentCacheStats().catch(() => ({ files: 0, bytes: 0 })),
    getAppWorker().catch(() => null),
    getPeriodicSyncState().catch((): PeriodicSyncState => 'unsupported'),
  ]);
  return { ...space, mail, attachments, offlineWorker: Boolean(worker), periodicSync };
}

/** Asks the browser not to evict AirSend's data when the disk runs low. */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}

export function formatBytes(bytes: number | null): string {
  if (bytes === null) return 'Unknown';
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[unit]}`;
}

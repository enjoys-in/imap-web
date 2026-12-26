import { clearCachedBodies, pruneMailCache } from '@/lib/idb/mailCacheMaintenance';
import { useMailStore } from '@/stores/useMailStore';
import { clearAttachmentCache, pruneAttachmentCache } from './attachmentCache';
import { currentOfflinePolicy } from './offlinePolicy';

export interface MaintenanceResult {
  removedMessages: number;
  removedBodies: number;
  removedAttachments: number;
}

let running: Promise<MaintenanceResult> | null = null;

async function run(): Promise<MaintenanceResult> {
  const policy = currentOfflinePolicy();
  if (!policy.enabled) {
    // Nothing may outlive the session: bodies and attachments go now, the
    // message list goes when the cache is next opened (see mailCacheCore).
    const removedBodies = await clearCachedBodies();
    await clearAttachmentCache();
    return { removedMessages: 0, removedBodies, removedAttachments: 0 };
  }

  const { selectedFolderId } = useMailStore.getState();
  const pruned = await pruneMailCache(policy, selectedFolderId || undefined);
  let removedAttachments = 0;
  if (policy.attachments) removedAttachments = await pruneAttachmentCache(policy.days);
  else await clearAttachmentCache();
  return { ...pruned, removedAttachments };
}

/**
 * Applies Settings → Offline to what is stored on this device. The folder on
 * screen is left alone so the open list never loses rows under the user.
 */
export function runOfflineMaintenance(): Promise<MaintenanceResult> {
  running ??= run().finally(() => {
    running = null;
  });
  return running;
}

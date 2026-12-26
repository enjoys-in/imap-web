'use client';

import { useCallback, useEffect, useState } from 'react';
import { useSyncManager } from '@/hooks/useSyncManager';
import { clearCachedEmails } from '@/lib/idb/mailCacheDb';
import { clearAttachmentCache } from '@/lib/offline/attachmentCache';
import { runOfflineMaintenance } from '@/lib/offline/offlineMaintenance';
import { getStorageOverview, requestPersistentStorage, type StorageOverview } from '@/lib/offline/storageOverview';
import { useAlertStore } from '@/stores/useAlertStore';
import { useToastStore } from '@/stores/useToastStore';

export type StorageAction = 'sync' | 'prune' | 'clear' | 'persist' | null;

/** Live numbers for Settings → Offline plus its storage actions. */
export function useOfflineStorageStatus() {
  const [overview, setOverview] = useState<StorageOverview | null>(null);
  const [busy, setBusy] = useState<StorageAction>(null);
  const { triggerManualSync, isBlocked, formattedCooldown } = useSyncManager();
  const addToast = useToastStore((s) => s.addToast);
  const showConfirm = useAlertStore((s) => s.showConfirm);

  const refresh = useCallback(async () => {
    setOverview(await getStorageOverview());
  }, []);

  useEffect(() => {
    let cancelled = false;
    void getStorageOverview().then((next) => {
      if (!cancelled) setOverview(next);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const run = useCallback(
    async (action: Exclude<StorageAction, null>, task: () => Promise<void>) => {
      setBusy(action);
      try {
        await task();
      } finally {
        setBusy(null);
        await refresh();
      }
    },
    [refresh]
  );

  const syncNow = () => run('sync', async () => void (await triggerManualSync()));

  const applyRetention = () =>
    run('prune', async () => {
      const result = await runOfflineMaintenance();
      addToast({
        title: 'Offline rules applied',
        description: `Removed ${result.removedMessages} messages, ${result.removedBodies} bodies and ${result.removedAttachments} attachments outside your offline settings.`,
        type: 'success',
      });
    });

  const clearAll = async () => {
    const ok = await showConfirm({
      title: 'Clear offline data?',
      description: 'Removes every message, body and attachment stored on this device. Mail downloads again while you are online.',
      type: 'confirm',
      confirmText: 'Clear',
    });
    if (!ok) return;
    await run('clear', async () => {
      await Promise.all([clearCachedEmails(), clearAttachmentCache()]);
      addToast({ title: 'Offline data cleared', description: 'Nothing from your mailbox is stored on this device now.', type: 'info' });
    });
  };

  const persist = () =>
    run('persist', async () => {
      const granted = await requestPersistentStorage();
      addToast(
        granted
          ? { title: 'Storage protected', description: 'The browser will keep AirSend’s offline data when space runs low.', type: 'success' }
          : { title: 'Not granted', description: 'The browser decided not to protect this site’s storage (it often requires an installed app).', type: 'warning' }
      );
    });

  return { overview, busy, refresh, syncNow, applyRetention, clearAll, persist, syncBlocked: isBlocked, syncCooldown: formattedCooldown };
}

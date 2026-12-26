'use client';

import { useCallback } from 'react';
import { useSettingsDraft } from '@/hooks/settings/useSettingsDraft';
import { clearCachedEmails } from '@/lib/idb/mailCacheDb';
import { clearAttachmentCache } from '@/lib/offline/attachmentCache';
import { runOfflineMaintenance } from '@/lib/offline/offlineMaintenance';
import { useAlertStore } from '@/stores/useAlertStore';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';

export const OFFLINE_KEYS = [
  'allowOfflineAccess',
  'offlineAccount',
  'offlineFoldersToSave',
  'offlineDaysToSave',
  'offlineIncludeAttachments',
  'offlineBackgroundSync',
] as const;

/**
 * Settings → Offline draft. Saving applies the new rules to the device cache
 * right away; turning offline access off offers to wipe what is stored now.
 */
export function useOfflineSettings() {
  const draftState = useSettingsDraft(OFFLINE_KEYS, 'Offline settings saved');
  const { draft, save } = draftState;
  const showConfirm = useAlertStore((s) => s.showConfirm);

  const saveAndApply = useCallback(async () => {
    const wasAllowed = useGeneralSettingsStore.getState().allowOfflineAccess !== false;
    save();
    await runOfflineMaintenance().catch(() => undefined);
    if (!wasAllowed || draft.allowOfflineAccess) return;
    const wipe = await showConfirm({
      title: 'Remove offline mail now?',
      description:
        'Offline access is off, so mail stored on this device is removed the next time AirSend starts. Remove it now instead?',
      type: 'confirm',
      confirmText: 'Remove now',
      cancelText: 'Next start',
    });
    if (wipe) await Promise.all([clearCachedEmails(), clearAttachmentCache()]);
  }, [draft.allowOfflineAccess, save, showConfirm]);

  return { ...draftState, save: saveAndApply };
}

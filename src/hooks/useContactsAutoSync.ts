'use client';

import { useContactsSyncStore } from '@/lib/contactsSync';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { usePeriodicSync } from './usePeriodicSync';

/** Contacts (CardDAV) on the schedule in Settings > Contacts. */
export function useContactsAutoSync(enabled: boolean) {
  const minutes = useGeneralSettingsStore((s) => s.contactsSyncMinutes ?? 5);
  usePeriodicSync({
    enabled,
    minutes,
    lastSyncedAt: () => useContactsSyncStore.getState().lastSyncedAt,
    run: () => void useContactsSyncStore.getState().syncInBackground(),
  });
}

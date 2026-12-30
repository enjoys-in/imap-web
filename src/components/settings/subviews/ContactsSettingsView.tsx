'use client';

import React from 'react';
import { RefreshCw, User } from '@/components/ui/icons';
import { SETTINGS_BUTTON_CLASS, SettingsCard, SettingsField, SettingsPage, SettingsSelect } from '@/components/settings/ui';
import { useContactsSyncStore } from '@/lib/contactsSync';
import { cn } from '@/lib/utils';
import { useContactsStore } from '@/stores/useContactsStore';
import { useGeneralSettingsStore, type CalendarSyncMinutes } from '@/stores/useGeneralSettingsStore';

const FREQUENCY_OPTIONS: { value: CalendarSyncMinutes; label: string }[] = [
  { value: 0, label: 'Only when AirSend opens' },
  { value: 1, label: 'Every minute' },
  { value: 5, label: 'Every 5 minutes' },
  { value: 15, label: 'Every 15 minutes' },
  { value: 30, label: 'Every 30 minutes' },
];

/** Settings > Contacts: how often the address book syncs with the CardDAV server. */
export function ContactsSettingsView() {
  const minutes = useGeneralSettingsStore((s) => s.contactsSyncMinutes ?? 5);
  const updateSettings = useGeneralSettingsStore((s) => s.updateSettings);
  const isSyncing = useContactsSyncStore((s) => s.isSyncing);
  const syncNow = useContactsSyncStore((s) => s.syncNow);
  const lastSyncedAt = useContactsStore((s) => s.lastSyncedAt);
  const lastSyncMessage = useContactsStore((s) => s.lastSyncMessage);
  const count = useContactsStore((s) => s.contacts.length);

  return (
    <SettingsPage title="Contacts" description="Your address book and how it syncs with the CardDAV server.">
      <SettingsCard
        title="Sync"
        icon={User}
        description="Contacts added or changed in other apps (iPhone, macOS, Thunderbird) over CardDAV appear here on this schedule. The server's copy wins; contacts only on this device stay."
      >
        <SettingsField
          label="Sync frequency"
          description={
            lastSyncedAt
              ? `Last synced ${new Date(lastSyncedAt).toLocaleString()}. Also syncs when you sign in or refresh.`
              : 'Also syncs when you sign in or refresh.'
          }
        >
          <SettingsSelect
            value={minutes}
            options={FREQUENCY_OPTIONS}
            onChange={(contactsSyncMinutes) => updateSettings({ contactsSyncMinutes })}
          />
        </SettingsField>
        <SettingsField label="Sync now" description={lastSyncMessage || `${count} contact${count === 1 ? '' : 's'} on this device.`}>
          <button type="button" onClick={() => void syncNow()} disabled={isSyncing} className={cn(SETTINGS_BUTTON_CLASS, 'flex items-center gap-1.5')}>
            <RefreshCw className={cn('w-3.5 h-3.5', isSyncing && 'animate-spin')} />
            <span>{isSyncing ? 'Syncing…' : 'Sync now'}</span>
          </button>
        </SettingsField>
      </SettingsCard>
    </SettingsPage>
  );
}

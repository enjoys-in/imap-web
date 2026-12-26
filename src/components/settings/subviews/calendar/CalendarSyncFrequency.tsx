'use client';

import React from 'react';
import { SettingsField, SettingsSelect } from '@/components/settings/ui';
import { useCalendarSyncStore } from '@/stores/useCalendarSyncStore';
import { useGeneralSettingsStore, type CalendarSyncMinutes } from '@/stores/useGeneralSettingsStore';

const FREQUENCY_OPTIONS: { value: CalendarSyncMinutes; label: string }[] = [
  { value: 0, label: 'Only when AirSend opens' },
  { value: 1, label: 'Every minute' },
  { value: 5, label: 'Every 5 minutes' },
  { value: 15, label: 'Every 15 minutes' },
  { value: 30, label: 'Every 30 minutes' },
];

export function CalendarSyncFrequency() {
  const minutes = useGeneralSettingsStore((s) => s.calendarSyncMinutes);
  const updateSettings = useGeneralSettingsStore((s) => s.updateSettings);
  const lastSyncedAt = useCalendarSyncStore((s) => s.lastSyncedAt);

  return (
    <SettingsField
      label="Sync frequency"
      description={
        lastSyncedAt
          ? `Last synced ${new Date(lastSyncedAt).toLocaleTimeString()}. Also syncs when you sign in or refresh.`
          : 'Also syncs when you sign in or refresh.'
      }
    >
      <SettingsSelect
        value={minutes}
        options={FREQUENCY_OPTIONS}
        onChange={(calendarSyncMinutes) => updateSettings({ calendarSyncMinutes })}
      />
    </SettingsField>
  );
}

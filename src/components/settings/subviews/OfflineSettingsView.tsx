'use client';

import React from 'react';
import { SettingsPage } from '@/components/settings/ui';
import { useOfflineSettings } from '@/hooks/settings/useOfflineSettings';
import { OfflineRulesCard } from './offline/OfflineRulesCard';
import { OfflineStorageStatusCard } from './offline/OfflineStorageStatusCard';

export function OfflineSettingsView() {
  const { draft, setField, isDirty, save, discard } = useOfflineSettings();

  return (
    <SettingsPage
      title="Offline"
      description="What AirSend keeps on this device so mail stays available without a connection."
      onSave={() => void save()}
      onDiscard={discard}
      isDirty={isDirty}
    >
      <OfflineRulesCard draft={draft} setField={setField} />
      <OfflineStorageStatusCard />
    </SettingsPage>
  );
}

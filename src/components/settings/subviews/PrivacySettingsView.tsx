'use client';

import React from 'react';
import { SettingsPage } from '@/components/settings/ui';
import { AiAssistSettingsCard } from './privacy/AiAssistSettingsCard';
import { ConnectedServicesCard } from './privacy/ConnectedServicesCard';
import { KeyVaultCard } from './privacy/KeyVaultCard';
import { TrackingProtectionCard } from './privacy/TrackingProtectionCard';

/** Changes here apply immediately. */
export function PrivacySettingsView() {
  return (
    <SettingsPage
      title="Privacy and data"
      description="Third-party connections, tracking protection, encryption keys and AI assist."
    >
      <ConnectedServicesCard />
      <TrackingProtectionCard />
      <KeyVaultCard />
      <AiAssistSettingsCard />
    </SettingsPage>
  );
}

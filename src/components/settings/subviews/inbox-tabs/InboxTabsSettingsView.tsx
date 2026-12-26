'use client';

import React from 'react';
import { SettingsPage } from '@/components/settings/ui';
import { InboxTabsCard } from './InboxTabsCard';
import { SenderTabRulesCard } from './SenderTabRulesCard';

export function InboxTabsSettingsView() {
  return (
    <SettingsPage
      title="Inbox tabs"
      description="Choose the tabs above your message list and which senders show in each. Messages stay in their folder. Changes are saved right away to your account."
    >
      <InboxTabsCard />
      <SenderTabRulesCard />
    </SettingsPage>
  );
}

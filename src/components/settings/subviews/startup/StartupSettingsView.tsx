'use client';

import React from 'react';
import { Calendar, History, Inbox, PlayCircle, SquarePen } from '@/components/ui/icons';
import { SettingsCard, SettingsChoiceGrid, SettingsPage, SettingsToggle } from '@/components/settings/ui';
import { useSettingsDraft } from '@/hooks/settings/useSettingsDraft';

const KEYS = ['startupFolder', 'restorePreviousWindows'] as const;

const STARTUP_OPTIONS = [
  { value: 'inbox', label: 'Inbox', description: 'Always start in your Inbox.', icon: Inbox },
  {
    value: 'last_opened',
    label: 'Continue where you left off',
    description: 'The folder, message or app you had open last.',
    icon: History,
  },
  { value: 'calendar', label: 'Calendar', description: 'Start with your calendar.', icon: Calendar },
] as const;

export function StartupSettingsView() {
  const { draft, setField, isDirty, save, discard } = useSettingsDraft(KEYS, 'Start-up settings saved');

  return (
    <SettingsPage
      title="Start up"
      description="What opens when you launch AirSend in a new tab or window."
      onSave={save}
      onDiscard={discard}
      isDirty={isDirty}
    >
      <SettingsCard
        title="Open on startup"
        icon={PlayCircle}
        description="Applies when AirSend opens on its default page; links to a specific message still open that message."
      >
        <SettingsChoiceGrid
          columns={3}
          options={STARTUP_OPTIONS}
          value={draft.startupFolder}
          onSelect={(value) => setField('startupFolder', value)}
        />
      </SettingsCard>

      <SettingsCard title="Unsent messages" icon={SquarePen}>
        <SettingsToggle
          label="Reopen unsent messages"
          description="A message you were still writing opens again after a reload or restart. Attachments need to be added again."
          checked={draft.restorePreviousWindows}
          onChange={(checked) => setField('restorePreviousWindows', checked)}
        />
      </SettingsCard>
    </SettingsPage>
  );
}

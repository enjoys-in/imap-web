'use client';

import React from 'react';
import { BellDot } from '@/components/ui/icons';
import { SettingsCard, SettingsToggle } from '@/components/settings/ui';
import { useClientValue } from '@/hooks/useClientValue';
import { supportsAppBadge } from '@/lib/appBadge';
import type { NotificationCardProps } from './notificationOptions';

export function BadgeRemindersCard({ draft, setField }: NotificationCardProps) {
  const iconBadge = useClientValue(supportsAppBadge, false);

  return (
    <SettingsCard title="Badges & reminders" icon={BellDot}>
      <SettingsToggle
        label="Unread count badge"
        description={
          iconBadge
            ? 'Shows the Inbox unread count on the installed app icon, on the tab icon and in the tab title, e.g. “(5) AirSend”.'
            : 'Shows the Inbox unread count on the tab icon and in the tab title, e.g. “(5) AirSend”. Install AirSend as an app to badge its icon too.'
        }
        checked={draft.badgeCountEnabled}
        onChange={(v) => setField('badgeCountEnabled', v)}
      />
      <SettingsToggle
        label="Calendar & meeting reminders"
        description="Reminder banners from 15 minutes before an event starts. Off stops checking for upcoming events altogether."
        checked={draft.calendarRemindersEnabled}
        onChange={(v) => setField('calendarRemindersEnabled', v)}
      />
    </SettingsCard>
  );
}

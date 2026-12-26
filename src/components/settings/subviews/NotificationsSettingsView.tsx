'use client';

import React from 'react';
import { SettingsPage } from '@/components/settings/ui';
import { useSettingsDraft } from '@/hooks/settings/useSettingsDraft';
import { BadgeRemindersCard } from './notifications/BadgeRemindersCard';
import { InAppNotificationsCard } from './notifications/InAppNotificationsCard';
import { PushNotificationsCard } from './notifications/PushNotificationsCard';
import { QuietHoursCard } from './notifications/QuietHoursCard';
import { VipSendersCard } from './notifications/VipSendersCard';
import { NOTIFICATION_KEYS } from './notifications/notificationOptions';

export function NotificationsSettingsView() {
  const { draft, setField, isDirty, save, discard } = useSettingsDraft(NOTIFICATION_KEYS, 'Notification settings saved');
  const cardProps = { draft, setField };

  return (
    <SettingsPage
      title="Notifications"
      description="Choose which new mail interrupts you, how, and when to keep quiet."
      onSave={save}
      onDiscard={discard}
      isDirty={isDirty}
    >
      <InAppNotificationsCard {...cardProps} />
      <PushNotificationsCard {...cardProps} />
      <VipSendersCard {...cardProps} />
      <QuietHoursCard {...cardProps} />
      <BadgeRemindersCard {...cardProps} />
    </SettingsPage>
  );
}

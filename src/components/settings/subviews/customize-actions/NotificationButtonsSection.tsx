'use client';

import React from 'react';
import { Bell, Globe, Mail } from '@/components/ui/icons';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { useToastStore } from '@/stores/useToastStore';
import { NOTIFICATION_ACTIONS, type NotificationActionType } from '@/constants';
import { SettingsCard, SettingsChoiceGrid } from '@/components/settings/ui';
import {
  MAX_NOTIFICATION_BUTTONS,
  NOTIFICATION_ACTION_OPTIONS,
  toggleLimited,
} from '@/components/mail/actions/mailActionCatalog';
import { cn } from '@/lib/utils';

const DEFAULT_BUTTONS: NotificationActionType[] = [NOTIFICATION_ACTIONS.OPEN, NOTIFICATION_ACTIONS.READ];

const CHANNELS = {
  inApp: {
    key: 'notificationInAppActions',
    title: 'In-app notification buttons',
    description: 'Buttons on the new-mail pop-up shown while AirSend is open.',
    icon: Bell,
  },
  push: {
    key: 'notificationPushActions',
    title: 'Desktop / push notification buttons',
    description: 'Buttons on system notifications when AirSend is in the background (browser support varies).',
    icon: Globe,
  },
} as const;

function NotificationPreview({ buttons, dark }: { buttons: NotificationActionType[]; dark: boolean }) {
  return (
    <div
      className={cn(
        'max-w-sm rounded-lg border p-3 shadow-md',
        dark ? 'bg-[#2b2b2b] border-neutral-700 text-white' : 'bg-white dark:bg-elevated border-neutral-200 dark:border-neutral-700'
      )}
    >
      <div className="flex items-start gap-2.5">
        <span className="w-8 h-8 rounded-full bg-accent/15 text-accent-fg flex items-center justify-center shrink-0">
          <Mail className="w-4 h-4" />
        </span>
        <div className="flex-1 min-w-0 space-y-1.5 pt-0.5">
          <span className="block w-24 h-2.5 rounded-full bg-neutral-300 dark:bg-neutral-600" />
          <span className="block w-40 h-2.5 rounded-full bg-neutral-200 dark:bg-neutral-700" />
        </div>
      </div>
      <div className="flex gap-2 mt-3">
        {buttons.map((id) => (
          <span
            key={id}
            className="flex-1 text-center text-[0.6875rem] font-semibold py-1 rounded border border-neutral-300 dark:border-neutral-600"
          >
            {NOTIFICATION_ACTION_OPTIONS.find((o) => o.value === id)?.label ?? id}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Pick up to two buttons for one notification channel. */
export function NotificationButtonsSection({ channel }: { channel: keyof typeof CHANNELS }) {
  const config = CHANNELS[channel];
  const buttons = useGeneralSettingsStore((s) => s[config.key] ?? DEFAULT_BUTTONS);
  const updateSettings = useGeneralSettingsStore((s) => s.updateSettings);
  const addToast = useToastStore((s) => s.addToast);

  const toggle = (value: NotificationActionType) => {
    const next = toggleLimited(buttons, value, MAX_NOTIFICATION_BUTTONS);
    if (!next) {
      addToast({ title: 'Keep at least one button', description: 'Notifications need one action.', type: 'warning' });
      return;
    }
    updateSettings({ [config.key]: next });
  };

  return (
    <SettingsCard
      title={config.title}
      icon={config.icon}
      description={config.description}
      actions={
        <span className="text-[0.6875rem] font-medium px-2 py-0.5 rounded-full bg-accent/10 text-accent-fg">
          {buttons.length} of {MAX_NOTIFICATION_BUTTONS}
        </span>
      }
    >
      <div className="space-y-4">
        <NotificationPreview buttons={buttons} dark={channel === 'push'} />
        <SettingsChoiceGrid options={NOTIFICATION_ACTION_OPTIONS} value={buttons} onSelect={toggle} columns={3} />
      </div>
    </SettingsCard>
  );
}

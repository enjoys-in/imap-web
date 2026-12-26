'use client';

import React from 'react';
import { Bell, Check, Send } from '@/components/ui/icons';
import { SETTINGS_BUTTON_CLASS, SettingsCard, SettingsChoiceGrid, SettingsField, SettingsToggle } from '@/components/settings/ui';
import { usePushPermission, type PermissionState } from '@/hooks/settings/usePushPermission';
import { toPushAudience } from '@/lib/notifications/mailAudience';
import { PUSH_AUDIENCE_OPTIONS, type NotificationCardProps } from './notificationOptions';

const PERMISSION_TEXT: Record<Exclude<PermissionState, 'granted'>, string> = {
  default: 'AirSend has not been allowed to show notifications yet.',
  denied: 'Notifications are blocked for this site. Allow them in your browser’s site settings.',
  unsupported: 'This browser cannot show notifications.',
};

export function PushNotificationsCard({ draft, setField }: NotificationCardProps) {
  const { permission, request, sendTest } = usePushPermission();
  const enabled = draft.pushNotificationsEnabled;
  const audience = toPushAudience(draft.pushNotificationAudience);

  const status =
    permission === 'granted' ? (
      <span className="px-1.5 py-0.5 rounded text-[0.625rem] bg-green-500/10 text-green-600 dark:text-green-400 font-medium flex items-center gap-1">
        <Check className="w-3 h-3" /> Allowed
      </span>
    ) : permission === 'default' ? (
      <button
        type="button"
        onClick={() => void request(audience, draft.pushIncludePreview)}
        className="h-7 px-2.5 text-[0.6875rem] bg-accent text-white rounded hover:bg-accent-hover transition-colors cursor-pointer"
      >
        Allow notifications
      </button>
    ) : null;

  return (
    <SettingsCard
      title="Desktop & push notifications"
      icon={Bell}
      description="System notifications while AirSend is in the background or closed."
      actions={status}
    >
      {permission !== 'granted' && (
        <p className="text-[0.6875rem] text-amber-700 dark:text-amber-400">{PERMISSION_TEXT[permission]}</p>
      )}
      <SettingsToggle
        label="Send push notifications"
        description="Uses Web Push so mail can notify you even when no AirSend tab is open."
        checked={enabled}
        onChange={(v) => setField('pushNotificationsEnabled', v)}
      />
      {enabled && (
        <>
          <SettingsField label="Which messages" description="Applied by the server, so it also works while AirSend is closed." stacked>
            <SettingsChoiceGrid
              options={PUSH_AUDIENCE_OPTIONS}
              value={audience}
              onSelect={(v) => setField('pushNotificationAudience', v)}
            />
          </SettingsField>
          <SettingsToggle
            label="Show sender and subject"
            description="Off shows only “New message” on the lock screen and in the notification center."
            checked={draft.pushIncludePreview}
            onChange={(v) => setField('pushIncludePreview', v)}
          />
          {permission === 'granted' && (
            <div>
              <button type="button" onClick={() => void sendTest()} className={SETTINGS_BUTTON_CLASS}>
                <Send className="w-3.5 h-3.5 text-accent-fg" />
                <span>Send test push</span>
              </button>
            </div>
          )}
        </>
      )}
    </SettingsCard>
  );
}

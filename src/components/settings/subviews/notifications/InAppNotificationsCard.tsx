'use client';

import React from 'react';
import { Laptop, Sparkles, Volume2 } from '@/components/ui/icons';
import { SETTINGS_BUTTON_CLASS, SettingsCard, SettingsChoiceGrid, SettingsField, SettingsToggle } from '@/components/settings/ui';
import { playNotificationChime } from '@/lib/notifications/chime';
import { useToastStore } from '@/stores/useToastStore';
import { IN_APP_AUDIENCE_OPTIONS, type NotificationCardProps } from './notificationOptions';

export function InAppNotificationsCard({ draft, setField }: NotificationCardProps) {
  const addToast = useToastStore((s) => s.addToast);
  const enabled = draft.inAppNotificationsEnabled;

  const previewBanner = () => {
    addToast({
      title: 'Preview: new message',
      description: 'This is how a new-mail banner looks with your current settings.',
      type: 'info',
    });
    if (draft.inAppSoundEnabled) playNotificationChime();
  };

  return (
    <SettingsCard
      title="In-app banners"
      icon={Laptop}
      description="Banners inside AirSend for new Inbox mail. Each account's Incoming mail settings can also turn its banners and sound off."
    >
      <SettingsToggle
        label="Show in-app banners"
        description="Pop up a banner with quick actions when new mail arrives."
        checked={enabled}
        onChange={(v) => setField('inAppNotificationsEnabled', v)}
      />
      {enabled && (
        <>
          <SettingsField label="Which messages" description="Messages that don't match still appear in the notification center." stacked>
            <SettingsChoiceGrid
              options={IN_APP_AUDIENCE_OPTIONS}
              value={draft.inAppNotificationAudience}
              onSelect={(v) => setField('inAppNotificationAudience', v)}
            />
          </SettingsField>
          <SettingsToggle
            label="Only when I'm addressed or @mentioned"
            description="Also require your address on To/Cc, or @yourname / @your-first-name in the subject or preview."
            checked={draft.inAppMentionsOnly}
            onChange={(v) => setField('inAppMentionsOnly', v)}
          />
          <SettingsToggle
            label="Play a sound"
            description="Plays the account's new-mail sound (or the AirSend chime for other alerts) while AirSend is on screen."
            checked={draft.inAppSoundEnabled}
            onChange={(v) => setField('inAppSoundEnabled', v)}
          />
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => playNotificationChime()} className={SETTINGS_BUTTON_CLASS}>
              <Volume2 className="w-3.5 h-3.5" />
              <span>Play test sound</span>
            </button>
            <button type="button" onClick={previewBanner} className={SETTINGS_BUTTON_CLASS}>
              <Sparkles className="w-3.5 h-3.5 text-[#0078d4]" />
              <span>Preview banner</span>
            </button>
          </div>
        </>
      )}
    </SettingsCard>
  );
}

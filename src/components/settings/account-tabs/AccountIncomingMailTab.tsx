'use client';

import React, { useRef, useState } from 'react';
import { BellRing, Upload, Volume2, X } from '@/components/ui/icons';
import type { IncomingMailSettings } from '@/types/perAccountSettings';
import { MAX_CUSTOM_SOUND_BYTES } from '@/lib/accountSettingsDefaults';
import { playNewMailSound, readSoundFile } from '@/lib/newMailSound';
import {
  SETTINGS_BUTTON_CLASS,
  SettingsCard,
  SettingsChoiceGrid,
  SettingsField,
  SettingsToggle,
} from '@/components/settings/ui';

interface AccountIncomingMailTabProps {
  settings: IncomingMailSettings;
  onChange: (updates: Partial<IncomingMailSettings>) => void;
}

const SOUND_CHOICES = [
  { value: 'default', label: 'AirSend chime', description: 'A short two-note tone.' },
  { value: 'custom', label: 'My own sound', description: 'Upload an MP3, WAV or OGG file.' },
] as const;

export function AccountIncomingMailTab({ settings, onChange }: AccountIncomingMailTabProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setFileError(null);
    try {
      const data = await readSoundFile(file, MAX_CUSTOM_SOUND_BYTES);
      onChange({ soundType: 'custom', customSoundData: data, customSoundName: file.name });
    } catch (err) {
      setFileError(err instanceof Error ? err.message : 'The file could not be used.');
    }
  };

  return (
    <div className="space-y-4">
      <SettingsCard
        title="When new mail arrives in the Inbox"
        icon={BellRing}
        description="Applies to this account. The Notifications page holds the switches for the whole app."
      >
        <SettingsToggle
          label="Show a banner"
          description="An in-app alert with quick actions while AirSend is open."
          checked={settings.showAlert}
          onChange={(showAlert) => onChange({ showAlert })}
        />
        <SettingsToggle
          label="Show a desktop notification"
          description="When AirSend is in a background tab. Needs notification permission in your browser."
          checked={settings.useSystemNotification}
          onChange={(useSystemNotification) => onChange({ useSystemNotification })}
        />
      </SettingsCard>

      <SettingsCard
        title="Sound"
        icon={Volume2}
        actions={
          <button type="button" onClick={() => playNewMailSound(settings)} className={SETTINGS_BUTTON_CLASS}>
            <Volume2 className="w-3.5 h-3.5" />
            <span>Play</span>
          </button>
        }
      >
        <SettingsToggle
          label="Play a sound"
          checked={settings.playSound}
          onChange={(playSound) => onChange({ playSound })}
        />
        <SettingsChoiceGrid
          options={SOUND_CHOICES}
          value={settings.soundType}
          onSelect={(soundType) => {
            if (soundType === 'custom' && !settings.customSoundData) fileRef.current?.click();
            else onChange({ soundType });
          }}
        />
        <SettingsField
          label="Sound file"
          description={settings.customSoundName || `No file chosen. Up to ${MAX_CUSTOM_SOUND_BYTES / 1024} KB.`}
        >
          <div className="flex items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={(e) => {
                void handleFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <button type="button" onClick={() => fileRef.current?.click()} className={SETTINGS_BUTTON_CLASS}>
              <Upload className="w-3.5 h-3.5" />
              <span>{settings.customSoundData ? 'Replace…' : 'Choose file…'}</span>
            </button>
            {settings.customSoundData && (
              <button
                type="button"
                onClick={() => onChange({ soundType: 'default', customSoundData: '', customSoundName: '' })}
                className={SETTINGS_BUTTON_CLASS}
                aria-label="Remove sound file"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </SettingsField>
        {fileError && (
          <p role="alert" className="text-[0.6875rem] text-red-600 dark:text-red-400">
            {fileError}
          </p>
        )}
      </SettingsCard>
    </div>
  );
}

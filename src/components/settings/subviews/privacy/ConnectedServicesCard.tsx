'use client';

import React from 'react';
import { Download, Globe } from '@/components/ui/icons';
import { SETTINGS_BUTTON_CLASS, SettingsCard, SettingsField, SettingsToggle } from '@/components/settings/ui';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { useToastStore } from '@/stores/useToastStore';

function downloadSettings() {
  const settings = Object.fromEntries(
    Object.entries(useGeneralSettingsStore.getState()).filter(([, value]) => typeof value !== 'function')
  );
  const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), settings }, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `airsend-settings-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Third-party requests (brand logos, AI assist) and a JSON copy of your preferences. */
export function ConnectedServicesCard() {
  const connectedServices = useGeneralSettingsStore((s) => s.connectedServices);
  const updateSettings = useGeneralSettingsStore((s) => s.updateSettings);
  const addToast = useToastStore((s) => s.addToast);

  const handleExport = () => {
    downloadSettings();
    addToast({ title: 'Settings exported', description: 'Your AirSend preferences were downloaded as JSON.', type: 'success' });
  };

  return (
    <SettingsCard title="Connected experiences & data" icon={Globe}>
      <SettingsToggle
        label="Connected experiences"
        description="Lets AirSend contact services outside your mail server: sender pictures and the optional AI assist below. Pictures are looked up through Google, which sees the domains your mail comes from but not the mail. Off means no third-party requests."
        checked={connectedServices}
        onChange={(v) => updateSettings({ connectedServices: v })}
      />
      <SettingsField
        label="Export settings"
        description="Download your general AirSend preferences (appearance, notifications, offline, mail view) as a JSON file."
      >
        <button type="button" onClick={handleExport} className={SETTINGS_BUTTON_CLASS}>
          <Download className="w-3.5 h-3.5" />
          <span>Export</span>
        </button>
      </SettingsField>
    </SettingsCard>
  );
}

'use client';

import React from 'react';
import { SettingsPage } from '@/components/settings/ui';
import { AboutSettingsBrandingCard } from './about/AboutSettingsBrandingCard';
import { AboutSettingsDiagnosticsCard } from './about/AboutSettingsDiagnosticsCard';
import { BackgroundJobsCard } from './about/BackgroundJobsCard';

export function AboutSettingsView() {
  return (
    <SettingsPage
      title="About & diagnostics"
      description="App version and updates, the live IMAP connection, server extensions and background jobs."
    >
      <AboutSettingsBrandingCard />
      <AboutSettingsDiagnosticsCard />
      <BackgroundJobsCard />
    </SettingsPage>
  );
}

'use client';

import React from 'react';
import { CalendarRange } from '@/components/ui/icons';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { SettingsCard, SettingsField, SettingsSelect } from '@/components/settings/ui';

const WEEK_START_OPTIONS = [
  { value: 'Sunday', label: 'Sunday' },
  { value: 'Monday', label: 'Monday' },
] as const;

/** First day of the week for the week and month views. */
export function WeekStartCard() {
  const firstDayOfWeek = useGeneralSettingsStore((s) => s.firstDayOfWeek);
  const updateSettings = useGeneralSettingsStore((s) => s.updateSettings);

  return (
    <SettingsCard title="Week" icon={CalendarRange}>
      <SettingsField label="First day of week" description="Applies right away to the week and month views.">
        <SettingsSelect
          value={firstDayOfWeek}
          options={WEEK_START_OPTIONS}
          onChange={(day) => updateSettings({ firstDayOfWeek: day })}
        />
      </SettingsField>
    </SettingsCard>
  );
}

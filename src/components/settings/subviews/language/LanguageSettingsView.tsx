'use client';

import React, { useMemo, useState } from 'react';
import { Clock, Globe } from '@/components/ui/icons';
import { SettingsCard, SettingsChoiceGrid, SettingsField, SettingsPage, SettingsSelect } from '@/components/settings/ui';
import { useSettingsDraft } from '@/hooks/settings/useSettingsDraft';
import { formatDisplayDate, formatFullDateTime } from '@/lib/dateUtils';
import { AUTO_TIME_ZONE, isValidTimeZone } from '@/lib/timeZones';
import {
  LANGUAGE_OPTIONS,
  TIME_FORMAT_OPTIONS,
  dateFormatOptions,
  timeZoneOptions,
  withCurrent,
} from './languageOptions';

const KEYS = ['language', 'timeZone', 'dateFormat', 'timeFormat'] as const;

export function LanguageSettingsView() {
  const { draft, setField, isDirty, save, discard } = useSettingsDraft(KEYS, 'Language and time saved');
  const zones = useMemo(() => timeZoneOptions(), []);
  const dateFormats = useMemo(() => dateFormatOptions(), []);
  // Sample instants for the preview: now, and a message from over a year ago.
  const [samples] = useState(() => {
    const now = new Date();
    return { now: now.toISOString(), old: new Date(now.getTime() - 400 * 86_400_000).toISOString() };
  });
  const zoneValue = isValidTimeZone(draft.timeZone) ? draft.timeZone : AUTO_TIME_ZONE;

  // How dates will look with the edited (unsaved) values.
  const prefs = { dateFormat: draft.dateFormat, timeFormat: draft.timeFormat, timeZone: zoneValue };

  return (
    <SettingsPage
      title="Language and time"
      description="Display language, time zone, and how dates and times appear across AirSend."
      onSave={save}
      onDiscard={discard}
      isDirty={isDirty}
    >
      <SettingsCard title="Language" icon={Globe} description="Sets the interface language and text direction.">
        <SettingsField label="Display language">
          <SettingsSelect
            value={draft.language}
            options={withCurrent(LANGUAGE_OPTIONS, draft.language)}
            onChange={(value) => setField('language', value)}
            className="w-full sm:w-72"
          />
        </SettingsField>
      </SettingsCard>

      <SettingsCard
        title="Time"
        icon={Clock}
        description="Used for message dates in the list, reading pane and notifications."
      >
        <SettingsField label="Time zone" description="Dates are shown in this zone, wherever you are.">
          <SettingsSelect
            value={zoneValue}
            options={zones}
            onChange={(value) => setField('timeZone', value)}
            className="w-full sm:w-80"
          />
        </SettingsField>
        <SettingsField label="Date format">
          <SettingsSelect
            value={draft.dateFormat}
            options={withCurrent(dateFormats, draft.dateFormat)}
            onChange={(value) => setField('dateFormat', value)}
            className="w-full sm:w-72"
          />
        </SettingsField>
        <SettingsField label="Time format" stacked>
          <SettingsChoiceGrid
            options={TIME_FORMAT_OPTIONS}
            value={draft.timeFormat}
            onSelect={(value) => setField('timeFormat', value)}
          />
        </SettingsField>
        <SettingsField label="Preview" description="How a message received now and one from last year will look.">
          <div className="text-right text-[0.6875rem] text-neutral-600 dark:text-neutral-300 space-y-0.5">
            <div className="font-mono">{formatFullDateTime(samples.now, prefs)}</div>
            <div className="font-mono">{formatDisplayDate(samples.old, 'relative', prefs)}</div>
          </div>
        </SettingsField>
      </SettingsCard>
    </SettingsPage>
  );
}

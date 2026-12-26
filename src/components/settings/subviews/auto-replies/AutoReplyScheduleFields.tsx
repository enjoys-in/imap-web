'use client';

import React from 'react';
import type { LocalDateTime } from '@/lib/autoReplySchedule';
import { TIME_OPTIONS } from '@/lib/autoReplySchedule';
import { SETTINGS_INPUT_CLASS, SettingsField, SettingsSelect } from '@/components/settings/ui';

interface DateTimeRowProps {
  label: string;
  value: LocalDateTime;
  onChange: (value: LocalDateTime) => void;
  disabled?: boolean;
}

function DateTimeRow({ label, value, onChange, disabled }: DateTimeRowProps) {
  return (
    <SettingsField label={label}>
      <div className="flex items-center gap-2">
        <input
          type="date"
          value={value.date}
          disabled={disabled}
          aria-label={`${label} date`}
          onChange={(e) => e.target.value && onChange({ ...value, date: e.target.value })}
          className={SETTINGS_INPUT_CLASS}
        />
        <SettingsSelect
          value={value.time}
          options={TIME_OPTIONS}
          disabled={disabled}
          onChange={(time) => onChange({ ...value, time })}
          className="min-w-28"
        />
      </div>
    </SettingsField>
  );
}

interface AutoReplyScheduleFieldsProps {
  start: LocalDateTime;
  end: LocalDateTime;
  onChange: (field: 'start' | 'end', value: LocalDateTime) => void;
  disabled?: boolean;
}

/** Start and end of the out-of-office window, in the browser's time zone. */
export function AutoReplyScheduleFields({ start, end, onChange, disabled }: AutoReplyScheduleFieldsProps) {
  return (
    <>
      <DateTimeRow label="Start" value={start} onChange={(v) => onChange('start', v)} disabled={disabled} />
      <DateTimeRow label="End" value={end} onChange={(v) => onChange('end', v)} disabled={disabled} />
    </>
  );
}

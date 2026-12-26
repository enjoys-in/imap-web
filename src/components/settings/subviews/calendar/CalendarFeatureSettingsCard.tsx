'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { CalendarDays, Save } from '@/components/ui/icons';
import { CalendarColorPicker } from '@/components/calendar/CalendarColorPicker';
import { DEFAULT_CALENDAR_COLOR } from '@/lib/calendarColors';
import { browserTimeZone, listTimeZones } from '@/lib/timeZones';
import type { UserCalendar } from '@/lib/api/handlers/calendar';
import { useCalendarsStore } from '@/stores/useCalendarsStore';
import { useToastStore } from '@/stores/useToastStore';
import {
  SETTINGS_BUTTON_CLASS,
  SETTINGS_INPUT_CLASS,
  SettingsCard,
  SettingsField,
  SettingsSelect,
} from '@/components/settings/ui';
import { CalendarSmtpStatus } from './CalendarSmtpStatus';

interface CalendarFeatureSettingsCardProps {
  /** Mount with `key={calendar.id}`. */
  calendar: UserCalendar;
  onConfigureSmtp: (calendar: UserCalendar) => void;
}

const initialTimezone = (tz?: string) => (tz && tz !== 'UTC' ? tz : browserTimeZone());

/** Name, description, colour and time zone of the account's calendar, saved to CalDev. */
export function CalendarFeatureSettingsCard({ calendar, onConfigureSmtp }: CalendarFeatureSettingsCardProps) {
  const update = useCalendarsStore((s) => s.update);
  const addToast = useToastStore((s) => s.addToast);
  const zones = useMemo(() => listTimeZones().map((z) => ({ value: z, label: z })), []);

  const [name, setName] = useState(calendar.name);
  const [description, setDescription] = useState(calendar.description || '');
  const [color, setColor] = useState(calendar.color || DEFAULT_CALENDAR_COLOR);
  const [timezone, setTimezone] = useState(initialTimezone(calendar.timezone));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isDirty =
    name.trim() !== calendar.name ||
    description.trim() !== (calendar.description || '') ||
    color !== (calendar.color || DEFAULT_CALENDAR_COLOR) ||
    timezone !== (calendar.timezone || '');

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed || pending) return;
    setPending(true);
    setError(null);
    try {
      await update(calendar.id, { name: trimmed, description: description.trim() || undefined, color, timezone });
      addToast({ title: 'Calendar saved', description: `"${trimmed}" was updated.`, type: 'success' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The calendar could not be saved.');
    } finally {
      setPending(false);
    }
  };

  return (
    <SettingsCard
      title="Calendar details"
      icon={CalendarDays}
      description="One calendar per email account."
      actions={
        <>
          <Link href="/calendar" className={SETTINGS_BUTTON_CLASS}>
            Open calendar
          </Link>
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={!isDirty || pending || !name.trim()}
            className="h-8 px-3 bg-accent hover:bg-accent-hover text-white text-xs font-semibold rounded flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{pending ? 'Saving…' : 'Save'}</span>
          </button>
        </>
      }
    >
      <SettingsField label="Name">
        <input
          value={name}
          required
          disabled={pending}
          onChange={(e) => setName(e.target.value)}
          className={`${SETTINGS_INPUT_CLASS} w-64`}
        />
      </SettingsField>
      <SettingsField label="Description" description="Optional.">
        <input
          value={description}
          disabled={pending}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Work, meetings and personal schedule"
          className={`${SETTINGS_INPUT_CLASS} w-64`}
        />
      </SettingsField>
      <SettingsField label="Colour" stacked>
        <CalendarColorPicker value={color} onChange={setColor} disabled={pending} />
      </SettingsField>
      <SettingsField label="Time zone" description="Saved with the calendar; CalDAV apps use it as its default time zone.">
        <SettingsSelect value={timezone} options={zones} onChange={setTimezone} disabled={pending} className="w-64" />
      </SettingsField>
      <CalendarSmtpStatus calendar={calendar} onConfigure={onConfigureSmtp} />
      {error && (
        <p role="alert" className="text-[0.6875rem] text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </SettingsCard>
  );
}

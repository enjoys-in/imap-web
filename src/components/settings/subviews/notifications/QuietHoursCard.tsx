'use client';

import React from 'react';
import { Moon } from '@/components/ui/icons';
import { SETTINGS_INPUT_CLASS, SettingsCard, SettingsField, SettingsSelect, SettingsToggle } from '@/components/settings/ui';
import { EVERY_DAY, WEEKDAYS, WEEKEND, isWithinQuietHours, sameDays } from '@/lib/notifications/quietHours';
import { cn } from '@/lib/utils';
import { useClientValue } from '@/hooks/useClientValue';
import { DAY_LABELS, type NotificationCardProps } from './notificationOptions';

type DayPreset = 'every' | 'weekdays' | 'weekends' | 'custom';

const DAY_PRESETS: readonly { value: DayPreset; label: string; days?: readonly number[] }[] = [
  { value: 'every', label: 'Every day', days: EVERY_DAY },
  { value: 'weekdays', label: 'Weekdays (Mon–Fri)', days: WEEKDAYS },
  { value: 'weekends', label: 'Weekends (Sat–Sun)', days: WEEKEND },
  { value: 'custom', label: 'Custom days' },
];

const presetOf = (days: readonly number[]): DayPreset =>
  DAY_PRESETS.find((p) => p.days && sameDays(days, p.days))?.value ?? 'custom';

const MINUTE = 60_000;
const currentMinute = () => Math.floor(Date.now() / MINUTE);
const everyMinute = (onTick: () => void) => {
  const timer = window.setInterval(onTick, MINUTE / 4);
  return () => window.clearInterval(timer);
};

export function QuietHoursCard({ draft, setField }: NotificationCardProps) {
  const minute = useClientValue(currentMinute, 0, everyMinute);
  const days = draft.quietHoursDays ?? [...EVERY_DAY];
  const enabled = draft.quietHoursEnabled;
  const activeNow =
    minute > 0 &&
    isWithinQuietHours(
      { enabled, start: draft.quietHoursStart, end: draft.quietHoursEnd, days, allowVip: draft.quietHoursAllowVip },
      new Date(minute * MINUTE)
    );

  const toggleDay = (day: number) =>
    setField('quietHoursDays', days.includes(day) ? days.filter((d) => d !== day) : [...days, day].sort());

  return (
    <SettingsCard
      title="Quiet hours"
      icon={Moon}
      description="Silence banners, sounds and push on a schedule. New mail still arrives and is listed in the notification center."
      actions={
        enabled && activeNow ? (
          <span className="px-1.5 py-0.5 rounded text-[0.625rem] font-medium bg-indigo-500/10 text-indigo-600 dark:text-indigo-300">
            Quiet now
          </span>
        ) : null
      }
    >
      <SettingsToggle
        label="Turn on quiet hours"
        description="A window that ends before it starts runs overnight, e.g. 22:00 → 07:00."
        checked={enabled}
        onChange={(v) => setField('quietHoursEnabled', v)}
      />
      {enabled && (
        <>
          <SettingsField label="From – to" description="Your device's local time.">
            <div className="flex items-center gap-2">
              <input
                type="time"
                value={draft.quietHoursStart}
                onChange={(e) => setField('quietHoursStart', e.target.value)}
                className={SETTINGS_INPUT_CLASS}
              />
              <span className="text-neutral-400">to</span>
              <input
                type="time"
                value={draft.quietHoursEnd}
                onChange={(e) => setField('quietHoursEnd', e.target.value)}
                className={SETTINGS_INPUT_CLASS}
              />
            </div>
          </SettingsField>
          <SettingsField label="Days" description="The day an overnight window starts on.">
            <div className="flex flex-col items-end gap-2">
              <SettingsSelect
                value={presetOf(days)}
                options={DAY_PRESETS}
                onChange={(preset) => {
                  const chosen = DAY_PRESETS.find((p) => p.value === preset)?.days;
                  if (chosen) setField('quietHoursDays', [...chosen]);
                }}
              />
              <div className="flex gap-1">
                {DAY_LABELS.map((label, day) => (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={days.includes(day)}
                    onClick={() => toggleDay(day)}
                    className={cn(
                      'w-9 h-7 rounded text-[0.6875rem] font-medium border cursor-pointer transition-colors',
                      days.includes(day)
                        ? 'bg-accent border-accent text-white'
                        : 'border-neutral-300 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:border-accent'
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </SettingsField>
          <SettingsToggle
            label="Let VIP senders through"
            description="Mail from your VIP list still notifies you during quiet hours. Background push while AirSend is closed is always collapsed into one silent notification."
            checked={draft.quietHoursAllowVip}
            onChange={(v) => setField('quietHoursAllowVip', v)}
          />
        </>
      )}
    </SettingsCard>
  );
}

import { format } from 'date-fns';
import type { TimeFormat } from '@/stores/useGeneralSettingsStore';
import { DATE_FORMAT_OPTIONS } from '@/lib/dateUtils';
import { AUTO_TIME_ZONE, browserTimeZone, listTimeZones, timeZoneOffsetLabel } from '@/lib/timeZones';

export interface Option<T extends string = string> {
  value: T;
  label: string;
}

/** Languages with a UI catalog in src/lib/i18n/translations.ts. */
export const LANGUAGE_OPTIONS: readonly Option[] = [
  { value: 'English (United States)', label: 'English (United States)' },
  { value: 'English (United Kingdom)', label: 'English (United Kingdom)' },
  { value: 'Hindi (India)', label: 'हिन्दी (Hindi)' },
  { value: 'Spanish (Spain)', label: 'Español (Spanish)' },
  { value: 'French (France)', label: 'Français (French)' },
  { value: 'German (Germany)', label: 'Deutsch (German)' },
  { value: 'Arabic (RTL)', label: 'العربية (Arabic, right-to-left)' },
];

export const TIME_FORMAT_OPTIONS: readonly Option<TimeFormat>[] = [
  { value: '12h', label: '12-hour (1:00 PM)' },
  { value: '24h', label: '24-hour (13:00)' },
];

const SAMPLE_DATE = new Date(2026, 10, 13, 13, 5);

export function dateFormatOptions(): Option[] {
  return DATE_FORMAT_OPTIONS.map((pattern) => ({
    value: pattern,
    label: `${pattern} (${format(SAMPLE_DATE, pattern)})`,
  }));
}

function offsetMinutes(label: string): number {
  const match = /UTC([+-])(\d{1,2}):?(\d{2})?/.exec(label);
  if (!match) return 0;
  const minutes = Number(match[2]) * 60 + Number(match[3] ?? 0);
  return match[1] === '-' ? -minutes : minutes;
}

/** Every IANA zone sorted by current UTC offset, led by "Automatic". */
export function timeZoneOptions(): Option[] {
  const now = new Date();
  const zones = listTimeZones().map((zone) => {
    const offset = timeZoneOffsetLabel(zone, now);
    return { zone, minutes: offsetMinutes(offset), label: `(${offset}) ${zone.replace(/_/g, ' ')}` };
  });
  zones.sort((a, b) => a.minutes - b.minutes || a.zone.localeCompare(b.zone));
  const browser = browserTimeZone();
  return [
    { value: AUTO_TIME_ZONE, label: `Automatic — follow this device (${browser.replace(/_/g, ' ')})` },
    ...zones.map(({ zone, label }) => ({ value: zone, label })),
  ];
}

/** Keeps an unknown stored value selectable so the select never shows a wrong option. */
export function withCurrent(options: readonly Option[], current: string): readonly Option[] {
  return options.some((option) => option.value === current) ? options : [...options, { value: current, label: current }];
}

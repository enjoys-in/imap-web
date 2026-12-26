import { format, formatDistanceToNowStrict, isSameDay, isSameYear } from 'date-fns';
import { useGeneralSettingsStore, type TimeFormat } from '@/stores/useGeneralSettingsStore';
import { resolveTimeZone, toZonedWallClock } from '@/lib/timeZones';

/**
 * Date and time formatting that follows Settings > General > Language and
 * time: date format, 12/24-hour clock and display time zone.
 */

export interface DateDisplayPrefs {
  dateFormat: string;
  timeFormat: TimeFormat;
  timeZone: string;
}

export const DEFAULT_DATE_FORMAT = 'M/d/yyyy';

export const DATE_FORMAT_OPTIONS: readonly string[] = [
  'M/d/yyyy',
  'd/M/yyyy',
  'dd/MM/yyyy',
  'dd.MM.yyyy',
  'yyyy-MM-dd',
  'd MMM yyyy',
  'MMM d, yyyy',
];

const RECENT_RELATIVE_MS = 6 * 3600_000;

export function getDateDisplayPrefs(): DateDisplayPrefs {
  const { dateFormat, timeFormat, timeZone } = useGeneralSettingsStore.getState();
  return { dateFormat, timeFormat, timeZone };
}

export const timePattern = (timeFormat: TimeFormat): string => (timeFormat === '24h' ? 'HH:mm' : 'h:mm a');

function toDate(value: string | number | Date): Date | null {
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function safeFormat(date: Date, pattern: string): string {
  try {
    return format(date, pattern || DEFAULT_DATE_FORMAT);
  } catch {
    return format(date, DEFAULT_DATE_FORMAT);
  }
}

/** The date as seen in the display time zone, plus "now" in the same zone. */
function zoned(date: Date, prefs: DateDisplayPrefs): { at: Date; now: Date } {
  const zone = resolveTimeZone(prefs.timeZone);
  return { at: toZonedWallClock(date, zone), now: toZonedWallClock(new Date(), zone) };
}

export function formatTime(value: string | number | Date, prefs = getDateDisplayPrefs()): string {
  const date = toDate(value);
  if (!date) return '';
  return format(zoned(date, prefs).at, timePattern(prefs.timeFormat));
}

export function formatDate(value: string | number | Date, prefs = getDateDisplayPrefs()): string {
  const date = toDate(value);
  if (!date) return '';
  return safeFormat(zoned(date, prefs).at, prefs.dateFormat);
}

export function formatDateTime(value: string | number | Date, prefs = getDateDisplayPrefs()): string {
  const date = toDate(value);
  if (!date) return '';
  const { at } = zoned(date, prefs);
  return `${safeFormat(at, prefs.dateFormat)} ${format(at, timePattern(prefs.timeFormat))}`;
}

/** Weekday, date and time, e.g. for a message header: "Tue 11/13/2026 1:05 PM". */
export function formatFullDateTime(value: string | number | Date, prefs = getDateDisplayPrefs()): string {
  const date = toDate(value);
  if (!date) return '';
  return `${format(zoned(date, prefs).at, 'EEE')} ${formatDateTime(date, prefs)}`;
}

/** Compact date for message lists: time today, weekday this year, else the date. */
export function formatDisplayDate(
  isoDate: string,
  mode: 'relative' | 'absolute' = 'relative',
  prefs = getDateDisplayPrefs()
): string {
  const date = toDate(isoDate);
  if (!date) return '';
  const { at, now } = zoned(date, prefs);
  const time = format(at, timePattern(prefs.timeFormat));

  if (isSameDay(at, now)) {
    const ageMs = Date.now() - date.getTime();
    if (mode === 'relative' && ageMs >= 0 && ageMs < RECENT_RELATIVE_MS) {
      return formatDistanceToNowStrict(date, { addSuffix: true });
    }
    return time;
  }
  if (mode === 'relative' && isSameYear(at, now)) return `${format(at, 'EEE')} ${time}`;
  return safeFormat(at, prefs.dateFormat);
}

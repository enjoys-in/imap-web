/**
 * IANA time zone helpers for the "Language and time" setting. The stored
 * value is an IANA name or `auto` (follow the browser).
 */

export const AUTO_TIME_ZONE = 'auto';

const FALLBACK_ZONES = [
  'UTC',
  'America/Los_Angeles',
  'America/Denver',
  'America/Chicago',
  'America/New_York',
  'America/Sao_Paulo',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Africa/Cairo',
  'Asia/Dubai',
  'Asia/Kolkata',
  'Asia/Singapore',
  'Asia/Shanghai',
  'Asia/Tokyo',
  'Australia/Sydney',
  'Pacific/Auckland',
];

export function browserTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

const validity = new Map<string, boolean>();

export function isValidTimeZone(zone: string): boolean {
  const known = validity.get(zone);
  if (known !== undefined) return known;
  let ok = false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone });
    ok = true;
  } catch {
    ok = false;
  }
  validity.set(zone, ok);
  return ok;
}

/** The zone to display times in; anything unknown (including legacy labels) means the browser's. */
export function resolveTimeZone(setting?: string | null): string {
  if (!setting || setting === AUTO_TIME_ZONE || !isValidTimeZone(setting)) return browserTimeZone();
  return setting;
}

export function listTimeZones(): string[] {
  try {
    const supported = (Intl as unknown as { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf;
    if (typeof supported === 'function') {
      const zones = supported('timeZone');
      if (zones.length) return zones.includes('UTC') ? zones : ['UTC', ...zones];
    }
  } catch {
    // Older engines: use the short list.
  }
  return FALLBACK_ZONES;
}

/** "UTC+05:30" style offset of a zone at `at`. */
export function timeZoneOffsetLabel(zone: string, at = new Date()): string {
  try {
    const name = new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'longOffset' })
      .formatToParts(at)
      .find((part) => part.type === 'timeZoneName')?.value;
    if (!name || name === 'GMT') return 'UTC+00:00';
    return name.replace('GMT', 'UTC');
  } catch {
    return '';
  }
}

const partFormatters = new Map<string, Intl.DateTimeFormat>();

function partsFormatter(zone: string): Intl.DateTimeFormat {
  let formatter = partFormatters.get(zone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    });
    partFormatters.set(zone, formatter);
  }
  return formatter;
}

/**
 * The wall-clock time of `date` in `zone`, as a local Date, so date-fns
 * formatting and same-day checks read as that zone.
 */
export function toZonedWallClock(date: Date, zone: string): Date {
  if (zone === browserTimeZone()) return date;
  try {
    const values: Record<string, number> = {};
    for (const part of partsFormatter(zone).formatToParts(date)) {
      if (part.type !== 'literal') values[part.type] = Number(part.value);
    }
    return new Date(values.year, values.month - 1, values.day, values.hour % 24, values.minute, values.second);
  } catch {
    return date;
  }
}

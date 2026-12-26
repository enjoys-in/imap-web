import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';

export interface QuietHoursSchedule {
  enabled: boolean;
  start: string;
  end: string;
  days: readonly number[];
  allowVip: boolean;
}

export const WEEKDAYS = [1, 2, 3, 4, 5] as const;
export const WEEKEND = [0, 6] as const;
export const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6] as const;

const toMinutes = (hhmm: string): number | null => {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return null;
  const minutes = Number(match[1]) * 60 + Number(match[2]);
  return minutes >= 0 && minutes < 24 * 60 ? minutes : null;
};

/**
 * Whether `now` falls in the quiet window. A window whose end is before its
 * start runs past midnight and belongs to the day it started on, so
 * "Fri 22:00 → 07:00" also covers Saturday 03:00. Equal start and end = all day.
 */
export function isWithinQuietHours(schedule: QuietHoursSchedule, now: Date = new Date()): boolean {
  if (!schedule.enabled || schedule.days.length === 0) return false;
  const start = toMinutes(schedule.start);
  const end = toMinutes(schedule.end);
  if (start === null || end === null) return false;

  const minute = now.getHours() * 60 + now.getMinutes();
  const today = now.getDay();
  const yesterday = (today + 6) % 7;
  const on = (day: number) => schedule.days.includes(day);

  if (start === end) return on(today);
  if (start < end) return on(today) && minute >= start && minute < end;
  return (on(today) && minute >= start) || (on(yesterday) && minute < end);
}

export function currentQuietHours(): QuietHoursSchedule {
  const s = useGeneralSettingsStore.getState();
  return {
    enabled: s.quietHoursEnabled,
    start: s.quietHoursStart,
    end: s.quietHoursEnd,
    days: s.quietHoursDays ?? EVERY_DAY,
    allowVip: s.quietHoursAllowVip,
  };
}

/** The VIP sender list (Settings → Notifications), lower-cased. */
export function vipSenderAddresses(): Set<string> {
  const list = useGeneralSettingsStore.getState().vipSenders ?? [];
  return new Set(list.map((address) => address.trim().toLowerCase()).filter(Boolean));
}

/** True when an alert should stay silent right now (quiet hours, unless a VIP is let through). */
export function isQuietFor(isVip: boolean, now: Date = new Date()): boolean {
  const schedule = currentQuietHours();
  if (!isWithinQuietHours(schedule, now)) return false;
  return !(schedule.allowVip && isVip);
}

export function sameDays(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && b.every((day) => a.includes(day));
}

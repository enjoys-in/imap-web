import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';

export type FirstDayOfWeek = 'Sunday' | 'Monday';

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** JS weekday (0 = Sunday) the week starts on. */
export const weekStartDay = (first: FirstDayOfWeek): number => (first === 'Monday' ? 1 : 0);

/** The calendar's event day index: 0 = Monday … 6 = Sunday, whatever the week start. */
export const mondayIndex = (date: Date): number => (date.getDay() + 6) % 7;

/** Midnight of the first day of the week containing `date`. */
export function startOfWeek(date: Date, first: FirstDayOfWeek): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const offset = (d.getDay() - weekStartDay(first) + 7) % 7;
  d.setDate(d.getDate() - offset);
  return d;
}

/** The seven dates of the week containing `date`, in display order. */
export function weekDates(date: Date, first: FirstDayOfWeek): Date[] {
  const start = startOfWeek(date, first);
  return Array.from({ length: 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
}

/** Short weekday names in display order. */
export function weekdayLabels(first: FirstDayOfWeek): string[] {
  const start = weekStartDay(first);
  return Array.from({ length: 7 }, (_, i) => WEEKDAY_SHORT[(start + i) % 7]);
}

/** How many days of the previous month lead the first row of a month grid. */
export function leadingDayCount(year: number, month: number, first: FirstDayOfWeek): number {
  return (new Date(year, month, 1).getDay() - weekStartDay(first) + 7) % 7;
}

/** The user's first day of week (Settings → Calendar → Week). */
export function useFirstDayOfWeek(): FirstDayOfWeek {
  return useGeneralSettingsStore((s) => s.firstDayOfWeek);
}

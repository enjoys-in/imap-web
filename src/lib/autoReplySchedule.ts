/** Date/time helpers for the automatic-replies schedule, in the browser's time zone. */

const pad = (n: number) => String(n).padStart(2, '0');

export interface LocalDateTime {
  /** YYYY-MM-DD */
  date: string;
  /** HH:mm (24h) */
  time: string;
}

export function browserTimeZoneName(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

/** Splits an instant into local date and a time rounded down to the half hour. */
export function toLocalParts(value: Date | string): LocalDateTime {
  const d = typeof value === 'string' ? new Date(value) : value;
  const minutes = d.getMinutes() >= 30 ? 30 : 0;
  return { date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, time: `${pad(d.getHours())}:${pad(minutes)}` };
}

/** "YYYY-MM-DDTHH:mm": a wall time the server reads in the time zone sent with it. */
export const toWallTime = ({ date, time }: LocalDateTime): string => `${date}T${time}`;

/** Milliseconds since epoch for a local date and time, or NaN. */
export const localPartsToMs = ({ date, time }: LocalDateTime): number => new Date(`${date}T${time}`).getTime();

/** Default window: from the next half hour until the same time tomorrow. */
export function defaultWindow(now = new Date()): { start: LocalDateTime; end: LocalDateTime } {
  const start = new Date(now);
  start.setMinutes(start.getMinutes() < 30 ? 30 : 60, 0, 0);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start: toLocalParts(start), end: toLocalParts(end) };
}

/** Half-hour time slots for a select, labelled in the user's locale. */
export const TIME_OPTIONS: readonly { value: string; label: string }[] = Array.from({ length: 48 }, (_, i) => {
  const hours = Math.floor(i / 2);
  const minutes = i % 2 ? 30 : 0;
  const label = new Date(2000, 0, 1, hours, minutes).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  return { value: `${pad(hours)}:${pad(minutes)}`, label };
});

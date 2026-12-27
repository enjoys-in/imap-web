import type { MailMessageMetadata } from '@/types';
import type { SnoozedItem } from '@/stores/useSnoozeStore';

/**
 * Snooze is stored on the server as an IMAP keyword carrying the wake time,
 * `$Snoozed_<unix seconds>`, so every AirSend session on the mailbox hides
 * the message and can bring it back when it is due.
 */
export const SNOOZE_KEYWORD_PREFIX = '$Snoozed_';

export function snoozeKeyword(until: Date): string {
  return `${SNOOZE_KEYWORD_PREFIX}${Math.floor(until.getTime() / 1000)}`;
}

function keywordsOf(message: MailMessageMetadata): string[] {
  const flags = Array.isArray(message.flags) ? message.flags.map(String) : [];
  return [...flags, ...(message.categoryKeywords ?? [])];
}

/** The snooze keyword on a message and its wake time, if it has one. */
export function readSnooze(message: MailMessageMetadata): { keyword: string; until: Date } | null {
  const keyword = keywordsOf(message).find((k) => k.startsWith(SNOOZE_KEYWORD_PREFIX));
  if (!keyword) return null;
  const seconds = Number(keyword.slice(SNOOZE_KEYWORD_PREFIX.length));
  return Number.isFinite(seconds) && seconds > 0 ? { keyword, until: new Date(seconds * 1000) } : null;
}

/** What to change on a message so it no longer counts as snoozed. */
export function withoutSnoozeKeyword(message: MailMessageMetadata): Partial<MailMessageMetadata> {
  const kept = (list: string[] | undefined) => list?.filter((k) => !k.startsWith(SNOOZE_KEYWORD_PREFIX));
  return {
    ...(message.flags ? { flags: kept(message.flags) } : {}),
    ...(message.categoryKeywords ? { categoryKeywords: kept(message.categoryKeywords) } : {}),
  };
}

function at(base: Date, days: number, hour: number, minute = 0): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  return d;
}

function nextWeekday(base: Date, weekday: number, hour: number): Date {
  const diff = (weekday - base.getDay() + 7) % 7 || 7;
  return at(base, diff, hour);
}

export interface SnoozePreset {
  id: 'later-today' | 'tomorrow' | 'weekend' | 'next-week';
  label: string;
  resolve: (now?: Date) => Date;
}

export const SNOOZE_PRESETS: readonly SnoozePreset[] = [
  {
    id: 'later-today',
    label: 'Later today',
    // 6 PM, or three hours from now when it's already late afternoon.
    resolve: (now = new Date()) => (now.getHours() < 15 ? at(now, 0, 18) : new Date(now.getTime() + 3 * 3600_000)),
  },
  { id: 'tomorrow', label: 'Tomorrow', resolve: (now = new Date()) => at(now, 1, 8) },
  { id: 'weekend', label: 'This weekend', resolve: (now = new Date()) => nextWeekday(now, 6, 8) },
  { id: 'next-week', label: 'Next week', resolve: (now = new Date()) => nextWeekday(now, 1, 8) },
];

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

function parseClock(text: string): { h: number; m: number } | null {
  const match = text.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i);
  if (!match) return null;
  let h = Number(match[1]);
  const m = Number(match[2] ?? 0);
  const meridiem = match[3]?.toLowerCase();
  if (meridiem === 'pm' && h < 12) h += 12;
  if (meridiem === 'am' && h === 12) h = 0;
  return h < 24 && m < 60 ? { h, m } : null;
}

/**
 * Turns what the menus send into a wake time: a Date, an ISO string, a preset
 * id/label, or older labels like "Tomorrow 8:00 AM", "Saturday 8:00 AM", "6:00 PM".
 */
export function parseSnoozeUntil(input: string | Date | undefined, now = new Date()): Date {
  if (input instanceof Date && !Number.isNaN(input.getTime())) return input;
  const text = String(input ?? '').trim();
  const iso = Date.parse(text);
  if (/^\d{4}-\d{2}-\d{2}/.test(text) && !Number.isNaN(iso)) return new Date(iso);

  const lower = text.toLowerCase();
  const preset = SNOOZE_PRESETS.find((p) => p.id === lower || p.label.toLowerCase() === lower || lower.startsWith(p.label.toLowerCase()));
  const clock = parseClock(lower.replace(/next\s+/, ''));
  if (lower.includes('tomorrow')) return at(now, 1, clock?.h ?? 8, clock?.m ?? 0);
  const weekday = WEEKDAYS.findIndex((day) => lower.includes(day));
  if (weekday >= 0) return nextWeekday(now, weekday, clock?.h ?? 8);
  if (preset) return preset.resolve(now);
  if (clock) {
    const today = at(now, 0, clock.h, clock.m);
    return today > now ? today : at(now, 1, clock.h, clock.m);
  }
  return SNOOZE_PRESETS[1].resolve(now);
}

/** "Today, 6:00 PM" / "Sat, 8:00 AM" / "Jan 12, 8:00 AM". */
export function formatSnoozeTime(date: Date, now = new Date()): string {
  const time = date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const days = Math.round((at(date, 0, 0).getTime() - at(now, 0, 0).getTime()) / 86_400_000);
  if (days === 0) return `Today, ${time}`;
  if (days === 1) return `Tomorrow, ${time}`;
  if (days > 1 && days < 7) return `${date.toLocaleDateString(undefined, { weekday: 'short' })}, ${time}`;
  return `${date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}, ${time}`;
}

/** What the snooze list keeps about a hidden message. */
export function toSnoozedItem(message: MailMessageMetadata, until: Date, keyword: string): SnoozedItem {
  return {
    id: message.id,
    folderId: message.folderId,
    accountId: message.accountId,
    until: until.toISOString(),
    keyword,
    message: {
      id: message.id,
      subject: message.subject,
      fromName: message.fromName,
      fromAddress: message.fromAddress,
      date: message.date,
      preview: message.preview,
      folderId: message.folderId,
      accountId: message.accountId,
      uid: message.uid,
    },
    snoozedAt: new Date().toISOString(),
  };
}

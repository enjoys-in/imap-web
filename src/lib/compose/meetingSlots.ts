import { format } from 'date-fns';
import { getAvailability } from '@/lib/api/handlers/calendar';

export interface MeetingSlot {
  id: string;
  start: Date;
  end: Date;
  label: string;
}

interface SlotOptions {
  /** Your address, looked up in CalDev for busy blocks. */
  email?: string;
  count?: number;
  durationMinutes?: number;
  dayStartHour?: number;
  dayEndHour?: number;
  businessDays?: number;
  now?: Date;
}

export interface SlotResult {
  slots: MeetingSlot[];
  /** False when CalDev couldn't be read, so busy times weren't checked. */
  checkedCalendar: boolean;
}

const overlaps = (a: { start: Date; end: Date }, b: { start: Date; end: Date }) => a.start < b.end && b.start < a.end;

/**
 * Free meeting times in working hours over the next business days, avoiding
 * the busy blocks CalDev reports for `email`. Spread across days (at most two
 * per day) so the recipient gets real choice.
 */
export async function findFreeSlots({
  email,
  count = 4,
  durationMinutes = 30,
  dayStartHour = 9,
  dayEndHour = 17,
  businessDays = 4,
  now = new Date(),
}: SlotOptions = {}): Promise<SlotResult> {
  const days: Date[] = [];
  for (let offset = 1; days.length < businessDays && offset <= 14; offset++) {
    const d = new Date(now);
    d.setDate(d.getDate() + offset);
    if (d.getDay() !== 0 && d.getDay() !== 6) days.push(d);
  }
  if (days.length === 0) return { slots: [], checkedCalendar: false };

  const rangeStart = new Date(days[0]);
  rangeStart.setHours(0, 0, 0, 0);
  const rangeEnd = new Date(days[days.length - 1]);
  rangeEnd.setHours(23, 59, 59, 999);

  let busy: { start: Date; end: Date }[] = [];
  let checkedCalendar = false;
  if (email) {
    const result = await getAvailability([email], rangeStart.toISOString(), rangeEnd.toISOString()).catch(() => []);
    const mine = result.find((r) => r.email.toLowerCase() === email.toLowerCase());
    if (mine?.allowed) {
      checkedCalendar = true;
      busy = (mine.busyBlocks ?? []).map((b) => ({ start: new Date(b.start), end: new Date(b.end) }));
    }
  }

  const slots: MeetingSlot[] = [];
  const stepMs = 30 * 60_000;
  const lengthMs = durationMinutes * 60_000;
  for (const day of days) {
    let perDay = 0;
    const start = new Date(day);
    start.setHours(dayStartHour, 0, 0, 0);
    const end = new Date(day);
    end.setHours(dayEndHour, 0, 0, 0);
    // Prefer a morning and an afternoon slot rather than two back-to-back.
    for (let t = start.getTime(); t + lengthMs <= end.getTime() && perDay < 2; t += stepMs) {
      const slot = { start: new Date(t), end: new Date(t + lengthMs) };
      if (busy.some((b) => overlaps(slot, b))) continue;
      if (perDay === 1 && slot.start.getHours() < 13) continue;
      slots.push({
        id: `${t}`,
        ...slot,
        label: `${format(slot.start, 'EEEE, MMM d')} · ${format(slot.start, 'h:mm a')} – ${format(slot.end, 'h:mm a')}`,
      });
      perDay++;
      if (slots.length >= count) return { slots, checkedCalendar };
    }
  }
  return { slots, checkedCalendar };
}

/** The paragraph inserted into an email for chosen slots. */
export function formatSlotsForEmail(slots: readonly MeetingSlot[]): string {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return `Here are a few times that work for me (${zone}):\n${slots.map((s) => `• ${s.label}`).join('\n')}\n\nLet me know which suits you, or suggest another time.`;
}

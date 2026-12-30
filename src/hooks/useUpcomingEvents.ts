'use client';

import { useEffect, useMemo, useState } from 'react';
import { useEventListener } from '@enjoys/react-api/events';
import { useSession } from '@/components/providers/SessionProvider';
import { APP_EVENTS, type AppEventMap } from '@/constants';
import { getAppointments } from '@/lib/api/handlers/calendar';
import type { Appointment } from '@/types';

const TICK_MS = 30_000;
/** The header shows the next event only when it starts within this window. */
const NEXT_WITHIN_MS = 7 * 24 * 60 * 60 * 1000;

const startOf = (a: Appointment) => new Date(a.startUtc).getTime();
const endOf = (a: Appointment) => new Date(a.endUtc).getTime();
const isSameLocalDay = (t: number, now: number) => new Date(t).toDateString() === new Date(now).toDateString();

export interface UpcomingEvents {
  /** The event on now, else the next one to start (within a week); declined and all-day ones are left out. */
  next: Appointment | null;
  /** True while `next` is on. */
  nextIsNow: boolean;
  /** Today's events that have not ended yet (all-day ones included). */
  todayRemaining: Appointment[];
  now: number;
}

/**
 * The calendar's next meeting and what is left today, for the header and the
 * side panel. Reads the cached appointments (the calendar keeps them; one
 * request at most), follows each calendar sync, and moves on as time passes.
 */
export function useUpcomingEvents(): UpcomingEvents {
  const { isAuthenticated } = useSession();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!isAuthenticated) return;
    let live = true;
    getAppointments()
      .then((list) => live && setAppointments(list))
      .catch(() => undefined);
    const timer = window.setInterval(() => setNow(Date.now()), TICK_MS);
    return () => {
      live = false;
      window.clearInterval(timer);
    };
  }, [isAuthenticated]);

  useEventListener<AppEventMap, typeof APP_EVENTS.CALENDAR_SYNCED>(APP_EVENTS.CALENDAR_SYNCED, (synced) => {
    if (synced) setAppointments(synced.appointments);
  });

  return useMemo(() => {
    const going = appointments.filter((a) => a.myResponse !== 'Declined' && endOf(a) > now);
    const timed = going
      .filter((a) => !a.isAllDay && startOf(a) - now <= NEXT_WITHIN_MS)
      .sort((a, b) => startOf(a) - startOf(b));
    const next = timed[0] ?? null;
    const todayRemaining = going
      .filter((a) => isSameLocalDay(startOf(a), now) || (startOf(a) <= now && endOf(a) > now))
      .sort((a, b) => startOf(a) - startOf(b));
    return { next, nextIsNow: Boolean(next && startOf(next) <= now), todayRemaining, now };
  }, [appointments, now]);
}

/** "now", "in 25 min", "at 3:30 PM", "tomorrow 10:00 AM", "Fri 9:00 AM". */
export function whenLabel(a: Appointment, now: number): string {
  const start = startOf(a);
  if (start <= now) return 'now';
  const minutes = Math.round((start - now) / 60_000);
  if (minutes < 60) return `in ${Math.max(1, minutes)} min`;
  const time = new Date(start).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  if (isSameLocalDay(start, now)) return `at ${time}`;
  if (isSameLocalDay(start, now + 86_400_000)) return `tomorrow ${time}`;
  return `${new Date(start).toLocaleDateString([], { weekday: 'short' })} ${time}`;
}

/** An http(s) link in the location (an online meeting), if any. */
export function meetingLink(a: Appointment): string | null {
  const match = /(https?:\/\/[^\s<>"]+)/i.exec(a.location ?? '');
  return match ? match[1] : null;
}

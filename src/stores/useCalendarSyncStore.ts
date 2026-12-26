'use client';

import { create } from 'zustand';
import { APP_EVENTS, dispatchAppEvent } from '@/constants';
import { adoptCachedAppointments, getAppointments, getSignedInEmail } from '@/lib/api/handlers/calendar';
import { listSubscriptions, syncSubscription } from '@/lib/api/handlers/calendarAdmin';
import { CROSSTAB_EVENTS, broadcastCrossTab } from '@/lib/broadcast/crossTabChannel';
import { getCachedCalendars, saveCachedAppointments, saveCachedCalendars } from '@/lib/idb/calendarCacheDb';
import { useCalendarsStore } from '@/stores/useCalendarsStore';
import { useToastStore } from '@/stores/useToastStore';
import type { Appointment } from '@/types';

export const ALL_CALENDARS = 'all';

export interface CalendarSyncedInTab {
  email: string;
  syncedAt: number;
  count: number;
}

interface CalendarSyncState {
  syncingId: string | null;
  lastSyncedAt: number | null;
  syncNow: (calendarId?: string) => Promise<void>;
  syncInBackground: () => Promise<void>;
  adoptFromTab: (synced?: CalendarSyncedInTab) => Promise<void>;
}

async function refreshExternalFeeds(calendarId: string): Promise<void> {
  const feedIds = new Set(
    useCalendarsStore
      .getState()
      .calendars.filter((c) => c.isReadOnly && (calendarId === ALL_CALENDARS || c.id === calendarId))
      .map((c) => c.id)
  );
  if (feedIds.size === 0) return;
  const subscriptions = (await listSubscriptions()).filter((s) => feedIds.has(s.calendar_id));
  const results = await Promise.allSettled(subscriptions.map((s) => syncSubscription(s.id)));
  const failed = results.find((r) => r.status === 'rejected');
  if (failed) throw failed.reason;
}

async function reloadCalendars(): Promise<void> {
  await useCalendarsStore.getState().load({ force: true });
  const { status, error, calendars } = useCalendarsStore.getState();
  if (status === 'error') throw new Error(error ?? undefined);
  await saveCachedCalendars(calendars);
}

async function pullAppointments(): Promise<Appointment[]> {
  const appointments = await getAppointments(undefined, undefined, undefined, { force: true, strict: true });
  await saveCachedAppointments(appointments);
  return appointments;
}

async function pullFromServer(): Promise<number> {
  const [appointments] = await Promise.all([pullAppointments(), reloadCalendars()]);
  const syncedAt = Date.now();
  dispatchAppEvent(APP_EVENTS.CALENDAR_SYNCED, { appointments });
  broadcastCrossTab<CalendarSyncedInTab>(CROSSTAB_EVENTS.CALENDAR_SYNCED, {
    email: getSignedInEmail(),
    syncedAt,
    count: appointments.length,
  });
  return syncedAt;
}

async function unlessAnotherTabSyncs(work: () => Promise<void>): Promise<void> {
  if (!navigator.locks) return work();
  await navigator.locks.request(`airsend-calendar-sync:${getSignedInEmail()}`, { ifAvailable: true }, (lock) =>
    lock ? work() : undefined
  );
}

let background: Promise<void> | null = null;

export const useCalendarSyncStore = create<CalendarSyncState>((set, get) => ({
  syncingId: null,
  lastSyncedAt: null,

  syncNow: async (calendarId = ALL_CALENDARS) => {
    if (get().syncingId) return;
    set({ syncingId: calendarId });
    const { addToast } = useToastStore.getState();
    const name = useCalendarsStore.getState().calendars.find((c) => c.id === calendarId)?.name;
    try {
      const [feeds] = await Promise.allSettled([refreshExternalFeeds(calendarId)]);
      set({ lastSyncedAt: await pullFromServer() });
      if (feeds.status === 'rejected') throw feeds.reason;
      addToast({
        title: 'Calendar synced',
        description: name ? `${name} is up to date.` : 'Your calendars are up to date.',
        type: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Calendar sync failed',
        description: (err instanceof Error && err.message) || 'The calendar server could not be reached.',
        type: 'error',
      });
    } finally {
      set({ syncingId: null });
    }
  },

  syncInBackground: () => {
    if (get().syncingId) return Promise.resolve();
    background ??= unlessAnotherTabSyncs(async () => set({ lastSyncedAt: await pullFromServer() }))
      .catch(() => undefined)
      .finally(() => {
        background = null;
      });
    return background;
  },

  adoptFromTab: async (synced) => {
    if (!synced || synced.email !== getSignedInEmail()) return;
    set({ lastSyncedAt: synced.syncedAt });
    const [appointments, calendars] = await Promise.all([adoptCachedAppointments(), getCachedCalendars()]);
    if (appointments.length !== synced.count) {
      dispatchAppEvent(APP_EVENTS.CALENDAR_SYNC, { background: true });
      return;
    }
    if (calendars.length > 0) {
      useCalendarsStore.setState({ calendars, status: 'ready', error: null, isUserNotFound: false, isUnauthorized: false });
    }
    dispatchAppEvent(APP_EVENTS.CALENDAR_SYNCED, { appointments });
  },
}));

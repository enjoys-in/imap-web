'use client';

import { APP_EVENTS, dispatchAppEvent } from '@/constants';
import { useCalendarsStore } from '@/stores/useCalendarsStore';
import { useCalendarSyncStore } from '@/stores/useCalendarSyncStore';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { usePeriodicSync } from './usePeriodicSync';

const requestSync = () => dispatchAppEvent(APP_EVENTS.CALENDAR_SYNC, { background: true });

/** Calendars on the schedule in Settings > Calendar. */
export function useCalendarAutoSync(enabled: boolean) {
  const minutes = useGeneralSettingsStore((s) => s.calendarSyncMinutes);
  usePeriodicSync({
    enabled,
    minutes,
    lastSyncedAt: () => useCalendarSyncStore.getState().lastSyncedAt,
    run: requestSync,
    canRun: () => !useCalendarsStore.getState().isUserNotFound,
  });
}

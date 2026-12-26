'use client';

import { useEffect, useRef } from 'react';
import { APP_EVENTS, dispatchAppEvent } from '@/constants';
import { useCalendarsStore } from '@/stores/useCalendarsStore';
import { useCalendarSyncStore } from '@/stores/useCalendarSyncStore';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';

const MINUTE_MS = 60_000;

const requestSync = () => dispatchAppEvent(APP_EVENTS.CALENDAR_SYNC, { background: true });

function canSync(): boolean {
  if (!navigator.onLine || useCalendarsStore.getState().isUserNotFound) return false;
  const hidden = document.visibilityState === 'hidden';
  return !hidden || useGeneralSettingsStore.getState().offlineBackgroundSync;
}

export function useCalendarAutoSync(enabled: boolean) {
  const minutes = useGeneralSettingsStore((s) => s.calendarSyncMinutes);
  const lastAttempt = useRef(0);

  useEffect(() => {
    if (!enabled) return;
    lastAttempt.current = Date.now();
    requestSync();
  }, [enabled]);

  useEffect(() => {
    if (!enabled || minutes === 0) return;
    const interval = minutes * MINUTE_MS;
    let timer: ReturnType<typeof setTimeout>;

    const lastSync = () => Math.max(lastAttempt.current, useCalendarSyncStore.getState().lastSyncedAt ?? 0);

    const syncWhenDue = () => {
      clearTimeout(timer);
      if (Date.now() - lastSync() >= interval && canSync()) {
        lastAttempt.current = Date.now();
        requestSync();
      }
      const untilDue = lastSync() + interval - Date.now();
      timer = setTimeout(syncWhenDue, untilDue > 0 ? untilDue : MINUTE_MS);
    };

    syncWhenDue();
    document.addEventListener('visibilitychange', syncWhenDue);
    window.addEventListener('online', syncWhenDue);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', syncWhenDue);
      window.removeEventListener('online', syncWhenDue);
    };
  }, [enabled, minutes]);
}

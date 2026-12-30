'use client';

import { useEventListener } from '@enjoys/react-api/events';
import { useSession } from '@/components/providers/SessionProvider';
import { APP_EVENTS, type AppEventMap } from '@/constants';
import { useCalendarAutoSync } from '@/hooks/useCalendarAutoSync';
import { useContactsAutoSync } from '@/hooks/useContactsAutoSync';
import { useCalendarSyncStore } from '@/stores/useCalendarSyncStore';

export function CalendarSyncBridge() {
  const { isAuthenticated } = useSession();
  const syncNow = useCalendarSyncStore((s) => s.syncNow);
  const syncInBackground = useCalendarSyncStore((s) => s.syncInBackground);

  useEventListener<AppEventMap, typeof APP_EVENTS.CALENDAR_SYNC>(APP_EVENTS.CALENDAR_SYNC, (request) => {
    void (request?.background ? syncInBackground() : syncNow(request?.calendarId));
  });
  useCalendarAutoSync(isAuthenticated);
  useContactsAutoSync(isAuthenticated);
  return null;
}

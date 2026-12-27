'use client';

import { useEffect } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { disablePush, enablePush, isPushSupported } from '@/lib/webPush';
import { toPushAudience } from '@/lib/notifications/mailAudience';
import { publishWorkerPref } from '@/lib/offline/serviceWorkerBridge';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';

export function usePushSubscriptionSync(isAuthenticated: boolean): void {
  const enabled = useGeneralSettingsStore((s) => s.pushNotificationsEnabled);
  const audience = useGeneralSettingsStore((s) => toPushAudience(s.pushNotificationAudience));
  const includePreview = useGeneralSettingsStore((s) => s.pushIncludePreview);
  const quietHours = useGeneralSettingsStore(
    useShallow((s) => ({
      enabled: s.quietHoursEnabled,
      start: s.quietHoursStart,
      end: s.quietHoursEnd,
      days: s.quietHoursDays,
    }))
  );

  // The service worker silences background push during quiet hours (public/sw.js).
  useEffect(() => {
    void publishWorkerPref('quiet-hours', quietHours);
  }, [quietHours]);

  useEffect(() => {
    if (!isAuthenticated || !isPushSupported() || Notification.permission !== 'granted') return;
    const run = enabled ? enablePush({ audience, includePreview }) : disablePush();
    void run.catch(() => undefined);
  }, [isAuthenticated, enabled, audience, includePreview]);

}

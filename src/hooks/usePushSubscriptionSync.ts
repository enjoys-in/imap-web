'use client';

import { useEffect } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { findRegisteredFolderByPath } from '@/lib/folders';
import { disablePush, enablePush, isPushSupported } from '@/lib/webPush';
import { toPushAudience } from '@/lib/notifications/mailAudience';
import { publishWorkerPref } from '@/lib/offline/serviceWorkerBridge';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { useMailStore } from '@/stores/useMailStore';

interface OpenMailMessage {
  type: 'airsend:open-mail';
  folder?: string;
  uid?: number;
}

const isOpenMail = (data: unknown): data is OpenMailMessage =>
  typeof data === 'object' && data !== null && (data as { type?: unknown }).type === 'airsend:open-mail';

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

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;

    const onMessage = (event: MessageEvent) => {
      if (!isOpenMail(event.data) || typeof event.data.folder !== 'string') return;
      const { selectedAccountId, setSelectedFolder } = useMailStore.getState();
      const folder = findRegisteredFolderByPath(event.data.folder, selectedAccountId);
      if (folder) setSelectedFolder(folder.id);
    };

    navigator.serviceWorker.addEventListener('message', onMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onMessage);
  }, []);
}

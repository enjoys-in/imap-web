'use client';

import { useCallback, useState } from 'react';
import { useClientValue } from '@/hooks/useClientValue';
import { toPushAudience } from '@/lib/notifications/mailAudience';
import { enablePush, requestWebPushPermission, sendTestNotification } from '@/lib/webPush';
import type { NotificationAudience } from '@/stores/useGeneralSettingsStore';
import { useToastStore } from '@/stores/useToastStore';

export type PermissionState = NotificationPermission | 'unsupported';

const readPermission = (): PermissionState =>
  typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported';

function subscribePermission(onChange: () => void) {
  let status: PermissionStatus | null = null;
  navigator.permissions
    ?.query({ name: 'notifications' })
    .then((s) => {
      status = s;
      s.addEventListener('change', onChange);
    })
    .catch(() => undefined);
  return () => status?.removeEventListener('change', onChange);
}

/** Browser notification permission plus the "allow" and "send test push" actions. */
export function usePushPermission() {
  const live = useClientValue(readPermission, 'default', subscribePermission);
  const [override, setOverride] = useState<PermissionState | null>(null);
  const permission = override ?? live;
  const addToast = useToastStore((s) => s.addToast);

  const request = useCallback(
    async (audience: NotificationAudience, includePreview: boolean) => {
      const granted = await requestWebPushPermission();
      setOverride(granted ? 'granted' : readPermission());
      if (!granted) {
        addToast({ title: 'Permission denied', description: 'Notifications are blocked in your browser settings.', type: 'warning' });
        return;
      }
      const setup = await enablePush({ audience: toPushAudience(audience), includePreview }).catch(() => null);
      addToast(
        setup === 'on'
          ? { title: 'Notifications allowed', description: 'AirSend will notify you about new mail, even when it is closed.', type: 'success' }
          : {
              title: 'Notifications allowed',
              description:
                setup === 'unconfigured'
                  ? 'Notifications work while AirSend is open. Background push is not set up on the server yet.'
                  : 'AirSend can show desktop notifications while it is open.',
              type: 'info',
            }
      );
    },
    [addToast]
  );

  const sendTest = useCallback(async () => {
    try {
      const result = await sendTestNotification();
      if (!result) {
        addToast({ title: 'No push subscription yet', description: 'Allow notifications and save your settings first.', type: 'warning' });
        return;
      }
      addToast(
        result.sent > 0
          ? { title: 'Test notification sent', description: 'It should appear in a moment, even when AirSend is closed.', type: 'success' }
          : { title: 'Test notification failed', description: 'The push service did not accept it. Try again in a moment.', type: 'warning' }
      );
    } catch (error) {
      addToast({
        title: 'Push is not available',
        description: error instanceof Error ? error.message : 'Try again later.',
        type: 'warning',
      });
    }
  }, [addToast]);

  return { permission, request, sendTest };
}

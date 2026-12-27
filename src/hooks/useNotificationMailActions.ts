'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { NOTIFICATION_ACTIONS, type NotificationActionType } from '@/constants';
import { emailsApi } from '@/lib/api';
import type { MailActionType } from '@/lib/events/mailActionEvents';
import { findRegisteredFolderByPath } from '@/lib/folders';
import { findRow } from '@/lib/mailRows';
import { MAIL_NOTIFICATION_EVENT, type MailNotificationDetail } from '@/lib/notifications/mailToastActions';
import { openMailFromNotification } from '@/lib/notifications/openMail';
import { useMailStore, useToastStore } from '@/stores';
import { dispatchMailAction } from './mailActionDispatcher';

const MAIL_ACTIONS: Partial<Record<NotificationActionType, MailActionType>> = {
  [NOTIFICATION_ACTIONS.READ]: 'mark-read',
  [NOTIFICATION_ACTIONS.DELETE]: 'delete',
  [NOTIFICATION_ACTIONS.ARCHIVE]: 'archive',
  [NOTIFICATION_ACTIONS.FLAG]: 'toggle-flag',
};

async function runOnMessage(action: MailActionType, path: string, uid: number): Promise<void> {
  const folder = findRegisteredFolderByPath(path, useMailStore.getState().selectedAccountId);
  const id = `msg-${uid}`;
  // New mail may not be in the open list; delete and undo need the message itself.
  const email = folder
    ? findRow(useMailStore.getState(), id, folder.id) ?? (await emailsApi.getEmailById(id, folder.id).catch(() => null))
    : null;
  if (!email) {
    useToastStore.getState().addToast({
      title: 'Message not found',
      description: 'It may have been moved or deleted since the notification.',
      type: 'warning',
    });
    return;
  }
  dispatchMailAction({ action, targetEmailId: id, targetEmail: email });
}

/** Runs the buttons of new-mail banners and of system notifications (public/sw.js). */
export function useNotificationMailActions(): void {
  const router = useRouter();

  useEffect(() => {
    const run = ({ action, path, uid }: MailNotificationDetail) => {
      if (action === NOTIFICATION_ACTIONS.OPEN) {
        openMailFromNotification(path, uid, (href) => router.push(href));
        return;
      }
      const mailAction = MAIL_ACTIONS[action];
      if (mailAction && uid) void runOnMessage(mailAction, path, uid);
    };

    const onBanner = (event: Event) => run((event as CustomEvent<MailNotificationDetail>).detail);
    const onWorker = ({ data }: MessageEvent) => {
      if (typeof data?.folder !== 'string') return;
      if (data.type === 'airsend:open-mail') run({ action: NOTIFICATION_ACTIONS.OPEN, path: data.folder, uid: data.uid });
      if (data.type === 'airsend:notification-action') run({ action: data.action, path: data.folder, uid: data.uid });
    };

    window.addEventListener(MAIL_NOTIFICATION_EVENT, onBanner);
    navigator.serviceWorker?.addEventListener('message', onWorker);
    return () => {
      window.removeEventListener(MAIL_NOTIFICATION_EVENT, onBanner);
      navigator.serviceWorker?.removeEventListener('message', onWorker);
    };
  }, [router]);
}

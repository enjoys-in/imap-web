import { NOTIFICATION_ACTIONS, type NotificationActionType } from '@/constants';
import type { ToastAction } from '@/stores/useToastStore';

const DEFAULT_ACTIONS: NotificationActionType[] = [NOTIFICATION_ACTIONS.OPEN, NOTIFICATION_ACTIONS.READ];

export const MAIL_NOTIFICATION_EVENT = 'airsend:mail-notification-action';

export interface MailNotificationDetail {
  action: NotificationActionType;
  /** Folder path the new mail arrived in. */
  path: string;
  uid?: number;
}

const BUTTONS: Record<NotificationActionType, Pick<ToastAction, 'label' | 'variant'>> = {
  [NOTIFICATION_ACTIONS.OPEN]: { label: 'Open' },
  [NOTIFICATION_ACTIONS.READ]: { label: 'Mark as read' },
  [NOTIFICATION_ACTIONS.DELETE]: { label: 'Delete', variant: 'danger' },
  [NOTIFICATION_ACTIONS.ARCHIVE]: { label: 'Archive' },
  [NOTIFICATION_ACTIONS.FLAG]: { label: 'Flag' },
};

/**
 * Buttons on a new-mail banner, in the order chosen under Customize actions.
 * useNotificationMailActions runs them.
 */
export function buildMailToastActions(
  chosen: readonly NotificationActionType[] | undefined,
  path: string,
  uid: number | undefined
): ToastAction[] {
  return (chosen?.length ? chosen : DEFAULT_ACTIONS).flatMap((action): ToastAction[] => {
    const button = BUTTONS[action];
    if (!button || (!uid && action !== NOTIFICATION_ACTIONS.OPEN)) return [];
    const detail: MailNotificationDetail = { action, path, uid };
    return [{ ...button, onClick: () => window.dispatchEvent(new CustomEvent(MAIL_NOTIFICATION_EVENT, { detail })) }];
  });
}

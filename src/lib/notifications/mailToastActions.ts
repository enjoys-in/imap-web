import { NOTIFICATION_ACTIONS, type NotificationActionType } from '@/constants';
import type { ToastAction } from '@/stores/useToastStore';

const DEFAULT_ACTIONS: NotificationActionType[] = [NOTIFICATION_ACTIONS.OPEN, NOTIFICATION_ACTIONS.READ];

const emit = (name: string, detail: Record<string, unknown>) =>
  window.dispatchEvent(new CustomEvent(name, { detail }));

const ACTION_EVENTS: Partial<Record<NotificationActionType, { label: string; event: string; variant?: ToastAction['variant'] }>> = {
  [NOTIFICATION_ACTIONS.READ]: { label: 'Mark as read', event: 'airsend:mark-read' },
  [NOTIFICATION_ACTIONS.DELETE]: { label: 'Delete', event: 'airsend:delete-mail', variant: 'danger' },
  [NOTIFICATION_ACTIONS.ARCHIVE]: { label: 'Archive', event: 'airsend:archive-mail' },
  [NOTIFICATION_ACTIONS.FLAG]: { label: 'Flag', event: 'airsend:flag-mail' },
};

/**
 * Buttons on a new-mail banner, in the order chosen under Customize actions.
 * They fire the window events MailActionController listens for.
 */
export function buildMailToastActions(
  chosen: readonly NotificationActionType[] | undefined,
  path: string,
  uid: number | undefined
): ToastAction[] {
  return (chosen?.length ? chosen : DEFAULT_ACTIONS).flatMap((action): ToastAction[] => {
    if (action === NOTIFICATION_ACTIONS.OPEN) {
      return [{ label: 'Open', onClick: () => emit('airsend:open-folder', { path }) }];
    }
    const spec = ACTION_EVENTS[action];
    if (!spec || !uid) return [];
    return [{ label: spec.label, variant: spec.variant, onClick: () => emit(spec.event, { uid, path }) }];
  });
}

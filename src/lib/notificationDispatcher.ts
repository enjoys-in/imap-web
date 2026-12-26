import { requestWebPushPermission } from './webPush';
import { playNotificationChime } from './notifications/chime';
import { toPushAudience } from './notifications/mailAudience';
import { isQuietFor } from './notifications/quietHours';
import { useToastStore, ToastType, ToastAction } from '@/stores/useToastStore';
import { useGeneralSettingsStore, type NotificationAudience } from '@/stores/useGeneralSettingsStore';

export interface DispatchNotificationOptions {
  title: string;
  body?: string;
  type?: ToastType;
  tag?: string;
  onClick?: () => void;
  isDirect?: boolean;
  isVip?: boolean;
  isHighPriority?: boolean;
  actions?: ToastAction[];
  duration?: number;
  /** Always show the in-app toast (e.g. meeting reminders), whatever the audience rules. */
  alwaysShowToast?: boolean;
}

const NOTIFICATION_ICON = '/icons/icon-192.png';

/** Whether the user is looking at this tab right now. */
export function isUserOnWindow(): boolean {
  if (typeof document === 'undefined' || typeof window === 'undefined') return false;
  return document.visibilityState === 'visible' && document.hasFocus();
}

interface AudienceFacts {
  isDirect: boolean;
  isVip: boolean;
  isHighPriority: boolean;
}

function passesAudience(audience: NotificationAudience, facts: AudienceFacts): boolean {
  if (audience === 'direct') return facts.isDirect;
  if (audience === 'vip') return facts.isVip;
  if (audience === 'high_priority') return facts.isHighPriority;
  return true;
}

function showSystemNotification(title: string, body: string | undefined, tag: string | undefined, onClick?: () => void) {
  if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') return;
  const { pushIncludePreview } = useGeneralSettingsStore.getState();
  try {
    const notification = new Notification(title, {
      body: pushIncludePreview ? body : 'New alert in AirSend',
      tag: tag || `notif-${Date.now()}`,
      icon: NOTIFICATION_ICON,
      badge: NOTIFICATION_ICON,
    });
    notification.onclick = () => {
      window.focus();
      onClick?.();
      notification.close();
    };
  } catch {
    // Some browsers only allow notifications from a service worker.
  }
}

/**
 * Shows an app alert according to the notification settings:
 * - on screen: an in-app toast (with the chime) when it passes the in-app rules;
 * - in the background: a system notification when it passes the push rules,
 *   plus a toast waiting for the user's return.
 * Quiet hours silence all of it (VIPs excepted when allowed); `alwaysShowToast`
 * alerts still get their toast, without sound.
 */
export function dispatchNotification({
  title,
  body,
  type = 'info',
  tag,
  onClick,
  isDirect = true,
  isVip = false,
  isHighPriority = false,
  actions,
  duration,
  alwaysShowToast = false,
}: DispatchNotificationOptions): 'in-app' | 'push' | null {
  const settings = useGeneralSettingsStore.getState();
  const facts = { isDirect, isVip, isHighPriority };
  const onWindow = isUserOnWindow();
  const quiet = isQuietFor(isVip);
  const toast = () => useToastStore.getState().addToast({ title, description: body, type, actions, duration, onClick });

  const inAppAllowed =
    alwaysShowToast ||
    (!quiet &&
      settings.inAppNotificationsEnabled &&
      passesAudience(settings.inAppNotificationAudience, facts) &&
      (!settings.inAppMentionsOnly || isDirect));

  if (onWindow) {
    if (!inAppAllowed) return null;
    toast();
    if (settings.inAppSoundEnabled && !quiet) playNotificationChime();
    return 'in-app';
  }

  if (inAppAllowed) toast();
  const pushAllowed =
    !quiet &&
    settings.pushNotificationsEnabled &&
    passesAudience(toPushAudience(settings.pushNotificationAudience), facts);
  if (!pushAllowed) return inAppAllowed ? 'in-app' : null;
  showSystemNotification(title, body, tag, onClick);
  return 'push';
}

export { requestWebPushPermission };

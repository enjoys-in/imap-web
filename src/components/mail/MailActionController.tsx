'use client';

import { useMailActionListener } from '@/hooks/useMailActionListener';
import { useNotificationMailActions } from '@/hooks/useNotificationMailActions';

/**
 * Headless controller mounted in AppShell to listen for and handle all
 * 'airsend:mail-action' custom events from header bars, context menus, and shortcuts, and the
 * buttons of new-mail notifications.
 */
export function MailActionController() {
  useMailActionListener();
  useNotificationMailActions();
  return null;
}

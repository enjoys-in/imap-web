'use client';

import { useAppBadge } from '@/hooks/useAppBadge';

/** Keeps the app-icon badge and tab title in step with the Inbox unread count. */
export function AppBadgeBridge() {
  useAppBadge();
  return null;
}

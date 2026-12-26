'use client';

import { useEffect } from 'react';
import { setAppBadge, titleWithUnreadCount } from '@/lib/appBadge';
import { faviconShows, setFaviconBadge } from '@/lib/faviconBadge';
import { useFolderStore } from '@/stores/useFolderStore';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { useMailStore } from '@/stores/useMailStore';

/** Unread count of the selected account's Inbox, from the live folder store. */
export function useInboxUnreadCount(): number {
  const accountId = useMailStore((s) => s.selectedAccountId);
  return useFolderStore((s) => {
    const inbox = s.byAccount[accountId ?? '']?.find((f) => f.special === 'Inbox');
    return Math.max(0, Number(inbox?.unreadCount) || 0);
  });
}

/**
 * Settings → Notifications → Unread badge: mirrors the Inbox unread count on
 * the app icon (Badging API), the tab icon and the tab title, and clears all
 * three when off.
 */
export function useAppBadge(): void {
  const enabled = useGeneralSettingsStore((s) => s.badgeCountEnabled);
  const unread = useInboxUnreadCount();
  const count = enabled ? unread : 0;

  useEffect(() => {
    setAppBadge(count);
    const apply = () => {
      const next = titleWithUnreadCount(document.title, count);
      if (next !== document.title) document.title = next;
      if (!faviconShows(count)) void setFaviconBadge(count);
    };
    apply();

    // Route changes rewrite <title>; put the count back each time.
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { subtree: true, childList: true, characterData: true });
    return () => observer.disconnect();
  }, [count]);

  useEffect(
    () => () => {
      setAppBadge(0);
      void setFaviconBadge(0);
      document.title = titleWithUnreadCount(document.title, 0);
    },
    []
  );
}

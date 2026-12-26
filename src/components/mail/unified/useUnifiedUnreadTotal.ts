'use client';

import { useSession } from '@/components/providers/SessionProvider';
import { useFolderStore } from '@/stores/useFolderStore';
import { useUnifiedInboxStore } from '@/stores/useUnifiedInboxStore';

/**
 * Unread messages across every signed-in INBOX. The active account's count is
 * the live one from the folder store (kept current by live sync); the others
 * come from their last read with their own token.
 */
export function useUnifiedUnreadTotal(): number {
  const { account } = useSession();
  const activeEmail = account?.email?.trim().toLowerCase() ?? '';
  const liveInboxUnread = useFolderStore((s) => {
    const folders = account?.id ? s.byAccount[account.id] : undefined;
    const inbox = folders?.find((f) => f.special === 'Inbox');
    return inbox ? Number(inbox.unreadCount) || 0 : null;
  });

  return useUnifiedInboxStore((s) =>
    s.accounts.reduce((sum, a) => {
      if (a.status === 'signin') return sum;
      if (a.email === activeEmail && liveInboxUnread !== null) return sum + liveInboxUnread;
      return sum + (Number(a.inbox?.unreadCount) || 0);
    }, 0)
  );
}

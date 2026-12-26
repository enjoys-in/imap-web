'use client';

import { useEffect } from 'react';
import { useFollowUpStore } from '@/stores/useFollowUpStore';
import { useMailStore } from '@/stores/useMailStore';
import { useToastStore } from '@/stores/useToastStore';
import { useMailToolsStore } from '@/stores/useMailToolsStore';
import { getCachedEmails } from '@/lib/idb/mailCacheDb';
import { detectReplies } from '@/lib/followUps';
import { useSession } from '@/components/providers/SessionProvider';
import { getUserEmails } from '@/lib/recipientUtils';

const CHECK_EVERY_MS = 120_000;

/**
 * Watches "waiting on" follow-ups: marks them replied when a reply shows up in
 * loaded or cached mail, and nudges once when one goes overdue.
 */
export function useFollowUpWatcher(): void {
  const { account, accounts } = useSession();
  const myEmailsKey = getUserEmails(account?.email, accounts).join(',');

  useEffect(() => {
    const myEmails = myEmailsKey ? myEmailsKey.split(',') : [];
    let cancelled = false;

    const check = async () => {
      const store = useFollowUpStore.getState();
      const waiting = store.items.filter((i) => !i.repliedAt);
      if (waiting.length === 0) return;

      const cached = await getCachedEmails().catch(() => []);
      if (cancelled) return;
      const replies = detectReplies(waiting, [...useMailStore.getState().localEmails, ...cached], myEmails);
      for (const [id, repliedAt] of replies) store.patch(id, { repliedAt });

      const now = Date.now();
      const overdue = waiting.filter((i) => !replies.has(i.id) && !i.nudgedAt && new Date(i.remindAt).getTime() <= now);
      for (const item of overdue) store.patch(item.id, { nudgedAt: new Date().toISOString() });
      if (overdue.length > 0) {
        useToastStore.getState().addToast({
          title: overdue.length === 1 ? 'No reply yet' : `${overdue.length} emails still waiting on a reply`,
          description: overdue.length === 1 ? `"${overdue[0].subject}" to ${overdue[0].to}` : 'Open Waiting on to follow up.',
          type: 'info',
        });
        useMailToolsStore.getState().notify('waiting');
      }
    };

    void check();
    const timer = window.setInterval(check, CHECK_EVERY_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [myEmailsKey]);
}

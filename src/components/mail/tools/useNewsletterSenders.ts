'use client';

import { useEffect, useMemo, useState } from 'react';
import { useMailStore } from '@/stores';
import { useInboxWorkflowStore } from '@/stores/useInboxWorkflowStore';
import { getCachedEmails } from '@/lib/idb/mailCacheDb';
import { groupNewsletterSenders } from '@/lib/newsletters';
import type { MailMessageMetadata } from '@/types';

/** Newsletter senders across loaded and cached mail for the current account. */
export function useNewsletterSenders() {
  const accountId = useMailStore((s) => s.selectedAccountId);
  const localEmails = useMailStore((s) => s.localEmails);
  const overrides = useInboxWorkflowStore((s) => s.senderOverrides);
  const [cached, setCached] = useState<MailMessageMetadata[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    getCachedEmails(undefined, accountId || undefined)
      .then((list) => !cancelled && setCached(list))
      .catch(() => !cancelled && setCached([]));
    return () => {
      cancelled = true;
    };
  }, [accountId]);

  const senders = useMemo(() => {
    const seen = new Set<string>();
    const all = [...localEmails, ...(cached ?? [])].filter((m) => {
      const key = `${m.folderId}:${m.id}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    return groupNewsletterSenders(all, overrides);
  }, [localEmails, cached, overrides]);

  return { senders, isLoading: cached === null };
}

'use client';

import { useEffect } from 'react';
import { startInboxTabsSync, stopInboxTabsSync } from '@/lib/inboxTabsSync';

export function useInboxTabsSync(accountId: string | undefined): void {
  useEffect(() => {
    if (!accountId) return;
    startInboxTabsSync(accountId);
    return () => stopInboxTabsSync();
  }, [accountId]);
}

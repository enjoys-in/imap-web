'use client';

import React, { useEffect } from 'react';
import { Layers } from '@/components/ui/icons';
import { useSession } from '@/components/providers/SessionProvider';
import { useUnifiedInboxStore } from '@/stores/useUnifiedInboxStore';
import { UNIFIED_INBOX_HASH } from '@/lib/accounts/unifiedInbox';
import { useUnifiedInboxHash } from '../unified/useUnifiedInboxHash';
import { useUnifiedUnreadTotal } from '../unified/useUnifiedUnreadTotal';
import { cn } from '@/lib/utils';

interface SidebarAllInboxesProps {
  compact?: boolean;
}

/** The All Inboxes entry at the top of the sidebar, shown once two or more accounts are signed in. */
export function SidebarAllInboxes({ compact = false }: SidebarAllInboxesProps) {
  const { accounts } = useSession();
  const isOpen = useUnifiedInboxHash();
  const unread = useUnifiedUnreadTotal();
  const hasEntries = useUnifiedInboxStore((s) => s.accounts.length > 0);
  const loadInboxes = useUnifiedInboxStore((s) => s.loadInboxes);
  const multi = accounts.length >= 2;

  useEffect(() => {
    // The badge needs every account's INBOX count even before the view is opened.
    if (multi && !hasEntries) void loadInboxes({ countsOnly: true });
  }, [multi, hasEntries, loadInboxes]);

  if (!multi) return null;

  return (
    <button
      type="button"
      onClick={() => {
        window.location.hash = `#${UNIFIED_INBOX_HASH}`;
      }}
      title="All Inboxes"
      aria-current={isOpen ? 'page' : undefined}
      className={cn(
        'w-full flex items-center gap-2 rounded text-sm transition-colors cursor-pointer',
        compact ? 'justify-center p-2' : 'px-2 py-1.5',
        isOpen
          ? 'bg-[#dbeafa] dark:bg-[#26384d] text-neutral-900 dark:text-white font-semibold'
          : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/70 dark:hover:bg-neutral-800'
      )}
    >
      <Layers className="w-4 h-4 shrink-0 text-[#0078d4]" />
      {!compact && <span className="truncate">All Inboxes</span>}
      {unread > 0 && (
        <span className={cn('text-xs font-semibold text-[#0078d4] dark:text-[#4da3ff]', compact ? 'sr-only' : 'ml-auto')}>
          {unread}
        </span>
      )}
    </button>
  );
}

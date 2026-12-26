'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Inbox, Loader2, RefreshCw } from '@/components/ui/icons';
import { useSession } from '@/components/providers/SessionProvider';
import { useUnifiedInboxStore } from '@/stores/useUnifiedInboxStore';
import { getActiveSessionEmail } from '@/lib/accounts/sessionVault';
import { mergeUnifiedInbox, type UnifiedMessage } from '@/lib/accounts/unifiedInbox';
import { MailListSkeleton } from '../list/MailListSkeleton';
import { UnifiedInboxContextMenu } from './UnifiedInboxContextMenu';
import { UnifiedInboxRow } from './UnifiedInboxRow';
import { UnifiedInboxStatus } from './UnifiedInboxStatus';
import { useUnifiedUnreadTotal } from './useUnifiedUnreadTotal';

/**
 * All Inboxes: page 1 of every signed-in account's INBOX, read in parallel
 * with each account's own token, merged newest first.
 *
 * Opening a message opens it in its own account: in place for the account
 * this tab works in, otherwise by switching to that account (a page load with
 * its session), so the body, flags and every action use that account's token
 * through the ordinary reading pane.
 */
export function UnifiedInboxView() {
  const { switchAccount } = useSession();
  const accounts = useUnifiedInboxStore((s) => s.accounts);
  const loadInboxes = useUnifiedInboxStore((s) => s.loadInboxes);
  const reloadAccount = useUnifiedInboxStore((s) => s.reloadAccount);
  const loadOlder = useUnifiedInboxStore((s) => s.loadOlder);
  const unread = useUnifiedUnreadTotal();
  const [menu, setMenu] = useState<{ message: UnifiedMessage; position: { x: number; y: number } } | null>(null);

  useEffect(() => {
    void loadInboxes();
  }, [loadInboxes]);

  const { rows } = useMemo(() => mergeUnifiedInbox(accounts), [accounts]);
  const isLoading = accounts.some((a) => a.status === 'loading');
  const isLoadingOlder = accounts.some((a) => a.loadingMore);
  const canLoadOlder = accounts.some((a) => a.status === 'ready' && a.hasMore);

  const openMessage = useCallback(
    (message: UnifiedMessage) => {
      const path = `inbox/${message.id}`;
      if (message.accountEmail === getActiveSessionEmail()) {
        window.location.hash = `#${path}`;
      } else {
        switchAccount(message.accountIndex, path);
      }
    },
    [switchAccount]
  );

  const openMenu = useCallback((event: React.MouseEvent, message: UnifiedMessage) => {
    event.preventDefault();
    setMenu({ message, position: { x: event.clientX, y: event.clientY } });
  }, []);
  const closeMenu = useCallback(() => setMenu(null), []);

  return (
    <div className="flex-1 min-w-0 flex flex-col h-full overflow-hidden bg-white dark:bg-neutral-900">
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-neutral-200 dark:border-neutral-800">
        <Inbox className="w-4 h-4 text-[#0078d4]" />
        <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">All Inboxes</h2>
        {unread > 0 && (
          <span className="text-xs text-neutral-500 dark:text-neutral-400">{unread} unread</span>
        )}
        <span className="text-xs text-neutral-400 dark:text-neutral-500">· {accounts.length} accounts</span>
        <button
          type="button"
          onClick={() => void loadInboxes()}
          disabled={isLoading}
          aria-label="Refresh All Inboxes"
          title="Refresh"
          className="ml-auto p-1.5 rounded text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className={isLoading ? 'w-4 h-4 animate-spin' : 'w-4 h-4'} />
        </button>
      </div>

      <UnifiedInboxStatus accounts={accounts} onRetry={(email) => void reloadAccount(email)} />

      <div className="flex-1 overflow-y-auto">
        {rows.length === 0 && (isLoading || accounts.length === 0) ? (
          <MailListSkeleton />
        ) : rows.length === 0 ? (
          <p className="p-6 text-center text-sm text-neutral-500 dark:text-neutral-400">
            {accounts.every((a) => a.status === 'error' || a.status === 'signin')
              ? 'None of your inboxes could be loaded.'
              : 'Your inboxes are empty.'}
          </p>
        ) : (
          <>
            {rows.map((message) => (
              <UnifiedInboxRow key={message.rowKey} message={message} onOpen={openMessage} onContextMenu={openMenu} />
            ))}
            {isLoading && <MailListSkeleton rows={3} />}
          </>
        )}

        {canLoadOlder && rows.length > 0 && (
          <div className="p-3 flex justify-center">
            <button
              type="button"
              onClick={() => void loadOlder()}
              disabled={isLoadingOlder}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-50 cursor-pointer"
            >
              {isLoadingOlder && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Load older
            </button>
          </div>
        )}
      </div>

      {menu && <UnifiedInboxContextMenu message={menu.message} position={menu.position} onOpen={openMessage} onClose={closeMenu} />}
    </div>
  );
}

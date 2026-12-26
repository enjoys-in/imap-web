'use client';

import React from 'react';
import { X } from '@/components/ui/icons';
import { findRow } from '@/lib/mailRows';
import { useMailStore } from '@/stores';
import { NewItemButton } from './NewItemButton';
import { MailCommandBarActions } from './MailCommandBarActions';
import { MailboxToolbarActions } from './MailboxToolbarActions';
import { MailCommandBarExportMenu } from './MailCommandBarExportMenu';
import { getRegisteredFolder, isTrashOrJunkFolder } from '@/lib/folders';

export function MailCommandBar() {
  const selectedIds = useMailStore((s) => s.selectedIds);
  const activeEmail = useMailStore((s) => findRow(s, s.selectedMailId, s.selectedMailFolderId));
  const selectedFolderId = useMailStore((s) => s.selectedFolderId);
  const clearSelectedIds = useMailStore((s) => s.clearSelectedIds);

  const hasEmailTarget = selectedIds.length > 0 || Boolean(activeEmail);
  const isMulti = selectedIds.length > 1;
  const isTrashOrJunk = isTrashOrJunkFolder(getRegisteredFolder(selectedFolderId));

  return (
    <div data-ui="command-bar" className="bg-elevated dark:bg-surface border-b border-neutral-200 dark:border-neutral-800 text-neutral-800 dark:text-neutral-200 shrink-0 select-none transition-colors">
      <div className="h-10 px-2 flex items-center gap-1 text-xs justify-between w-full min-w-0">
        <div className="flex items-center gap-1 min-w-0 flex-1">
          <NewItemButton />

          <MailCommandBarActions />

          {/* Multi-select Badge */}
          {isMulti && (
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-accent/10 dark:bg-accent/20 text-accent-fg dark:text-accent-fg font-medium text-[0.6875rem] shrink-0 border border-accent/40 dark:border-accent/40">
              <span>{selectedIds.length} selected</span>
              <button onClick={clearSelectedIds} title="Clear selection" className="hover:text-red-500 cursor-pointer p-0.5 rounded-full">
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* Mailbox Mode Badge when no email selected */}
          {!hasEmailTarget && (
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-neutral-200/70 dark:bg-neutral-800/80 text-neutral-600 dark:text-neutral-300 text-[0.6875rem] font-medium shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Mailbox Mode</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <MailCommandBarExportMenu />
        </div>

        {isTrashOrJunk && (
          <div className="flex items-center gap-1 shrink-0">
            <div className="h-4 w-px bg-neutral-300 dark:bg-neutral-700/80 mx-1 shrink-0" />
            <MailboxToolbarActions
              folderId={selectedFolderId}
              hasEmailTarget={hasEmailTarget}
            />
          </div>
        )}
      </div>

      {/* Global surfaces opened from menus and actions */}
    </div>
  );
}

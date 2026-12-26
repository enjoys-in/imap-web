'use client';

import React from 'react';
import { Paperclip, Flag } from '@/components/ui/icons';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { formatDisplayDate } from '@/lib/dateUtils';
import { accountColorClass, type UnifiedMessage } from '@/lib/accounts/unifiedInbox';
import { cn } from '@/lib/utils';

interface UnifiedInboxRowProps {
  message: UnifiedMessage;
  onOpen: (message: UnifiedMessage) => void;
  onContextMenu: (event: React.MouseEvent, message: UnifiedMessage) => void;
}

/** One message in All Inboxes, with a chip naming the account it came to. */
export const UnifiedInboxRow = React.memo(function UnifiedInboxRow({ message, onOpen, onContextMenu }: UnifiedInboxRowProps) {
  const isCompact = useGeneralSettingsStore((s) => s.density === 'compact');
  const dateDisplayFormat = useGeneralSettingsStore((s) => s.dateDisplayFormat || 'relative');
  const unread = !message.isRead;

  return (
    <button
      type="button"
      onClick={() => onOpen(message)}
      onContextMenu={(event) => onContextMenu(event, message)}
      className={cn(
        'w-full text-left flex gap-2.5 border-b border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800/70 transition-colors cursor-pointer',
        isCompact ? 'px-2.5 py-2' : 'px-3 py-2.5',
        unread && 'bg-[#f3f8fd] dark:bg-[#1b2633]'
      )}
    >
      <span
        aria-hidden
        className={cn('mt-1.5 w-2 h-2 rounded-full shrink-0', unread ? 'bg-[#0078d4]' : 'bg-transparent')}
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              'truncate text-sm',
              unread ? 'font-semibold text-neutral-900 dark:text-neutral-100' : 'text-neutral-700 dark:text-neutral-300'
            )}
          >
            {message.fromName || message.fromAddress || '(unknown sender)'}
          </span>
          <span className="ml-auto flex items-center gap-1.5 shrink-0 text-xs text-neutral-500 dark:text-neutral-400">
            {message.hasAttachments && <Paperclip className="w-3.5 h-3.5" aria-label="Has attachments" />}
            {message.isFlagged && <Flag className="w-3.5 h-3.5 text-red-500" aria-label="Flagged" />}
            <time dateTime={message.date}>{formatDisplayDate(message.date, dateDisplayFormat)}</time>
          </span>
        </div>
        <p
          className={cn(
            'truncate text-[13px]',
            unread ? 'font-semibold text-[#0078d4] dark:text-[#4da3ff]' : 'text-neutral-800 dark:text-neutral-200'
          )}
        >
          {message.subject || '(no subject)'}
        </p>
        <div className="flex items-center gap-2 mt-0.5">
          <span
            className="inline-flex items-center gap-1 max-w-[45%] shrink-0 rounded px-1.5 py-px text-[11px] bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300"
            title={`Delivered to ${message.accountEmail}`}
          >
            <span className={cn('w-2 h-2 rounded-full shrink-0', accountColorClass(message.accountIndex))} aria-hidden />
            <span className="truncate">{message.accountEmail}</span>
          </span>
          {!isCompact && message.preview && (
            <span className="truncate text-xs text-neutral-500 dark:text-neutral-400">{message.preview}</span>
          )}
        </div>
      </div>
    </button>
  );
});

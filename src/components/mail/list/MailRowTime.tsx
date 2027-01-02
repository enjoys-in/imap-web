import React from 'react';
import { CornerUpLeft, Paperclip } from '@/components/ui/icons';
import { cn } from '@/lib/utils';

interface MailRowTimeProps {
  dateFormatted: string;
  isRead: boolean;
  hasAttachments?: boolean;
  isAnswered?: boolean;
  /** The unread dot, shown just before the time. */
  showDot?: boolean;
  className?: string;
}

/**
 * A mail row's time, with its attachment and replied icons and the unread dot
 * beside it, so the avatars stay in one straight column. Unread: the time is bold.
 */
export function MailRowTime({ dateFormatted, isRead, hasAttachments, isAnswered, showDot, className }: MailRowTimeProps) {
  return (
    <span className={cn('flex items-center gap-1 shrink-0', className)}>
      {hasAttachments && <Paperclip aria-label="Has attachments" className="w-3.5 h-3.5 text-neutral-400" />}
      {isAnswered && <CornerUpLeft aria-label="Replied" className="w-3.5 h-3.5 text-accent-fg" />}
      {showDot && <span data-ui="unread-dot" aria-label="Unread" className="w-1.5 h-1.5 rounded-full bg-accent shrink-0" />}
      <span
        className={cn(
          'text-[0.6875rem]',
          isRead ? 'font-medium text-neutral-500 dark:text-neutral-400' : 'font-bold text-neutral-900 dark:text-white'
        )}
      >
        {dateFormatted}
      </span>
    </span>
  );
}

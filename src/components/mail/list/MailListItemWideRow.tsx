import React from 'react';
import { Paperclip } from '@/components/ui/icons';
import { MailMessage, MailMessageMetadata } from '@/types';
import { cn } from '@/lib/utils';
import { VerifiedSenderTick } from '@/components/mail/VerifiedSenderTick';
import { ImportantMark } from './ImportantMark';
import { MailCategoryChips } from './MailCategoryChips';
import { MailQuickActionChips } from './MailQuickActionChips';

interface MailListItemWideRowProps {
  email: MailMessageMetadata | MailMessage;
  senderText?: string;
  dateFormatted: string;
  hasThread: boolean;
}

export function MailListItemWideRow({ email, senderText, dateFormatted, hasThread }: MailListItemWideRowProps) {
  return (
    <div className="flex-1 flex items-center gap-3 min-w-0 py-0.5">
      <div className="w-48 sm:w-64 shrink-0 flex items-center gap-1.5 min-w-0">
        <span
          className={cn(
            'truncate text-sm',
            !email.isRead ? 'font-bold text-neutral-900 dark:text-white' : 'font-semibold text-neutral-700 dark:text-neutral-300'
          )}
        >
          {senderText || email.fromName || email.fromAddress}
        </span>
        <VerifiedSenderTick message={email} />
        {hasThread && email.threadCount && email.threadCount > 1 && (
          <span className="text-[0.625rem] font-semibold px-1.5 py-0.2 rounded-full bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 shrink-0">
            {email.threadCount}
          </span>
        )}
      </div>

      <div className="flex-1 min-w-0 flex items-center gap-2 truncate">
        <span
          className={cn(
            'text-sm truncate shrink-0 max-w-[40%]',
            !email.isRead ? 'font-bold text-neutral-900 dark:text-white' : 'font-medium text-neutral-800 dark:text-neutral-200'
          )}
        >
          {email.subject || '(No subject)'}
        </span>
        <MailQuickActionChips email={email} />
        <ImportantMark email={email} />
        <MailCategoryChips email={email} />
        <span className="text-xs text-neutral-400 dark:text-neutral-500 truncate">{email.preview}</span>
        {email.hasAttachments && <Paperclip className="w-3.5 h-3.5 text-neutral-400 shrink-0 ml-auto" />}
      </div>

      <div className="w-24 shrink-0 text-right text-[0.6875rem] text-neutral-500 dark:text-neutral-400 font-medium">
        {dateFormatted}
      </div>
    </div>
  );
}

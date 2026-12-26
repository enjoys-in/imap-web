'use client';

import React from 'react';
import { ChevronDown } from '@/components/ui/icons';
import type { MailMessage, MailMessageMetadata } from '@/types';
import { cn } from '@/lib/utils';
import { ConversationMessageStack } from './ConversationMessageStack';

interface ReadingPaneHistoryProps {
  messages: (MailMessage | MailMessageMetadata)[];
  /** Resets the stack's expand state when another message opens. */
  conversationKey: string;
  hidden: boolean;
  onToggle: () => void;
  myEmails: string[];
  allowExternalImages: boolean;
}

/** "Show/Hide message history" toggle and the conversation's other messages. */
export function ReadingPaneHistory({ messages, conversationKey, hidden, onToggle, myEmails, allowExternalImages }: ReadingPaneHistoryProps) {
  const count = messages.length > 0 ? ` (${messages.length})` : '';
  return (
    <>
      <div className="p-4 pt-2">
        <button
          type="button"
          onClick={onToggle}
          className="flex items-center gap-1.5 text-xs font-semibold text-accent-fg hover:text-accent-fg dark:text-accent-fg dark:hover:text-accent-fg transition-colors cursor-pointer select-none"
        >
          <ChevronDown className={cn('w-3.5 h-3.5 transition-transform duration-250 ease-in-out', hidden && '-rotate-90')} />
          <span>{hidden ? `Show message history${count}` : `Hide message history${count}`}</span>
        </button>
      </div>
      {messages.length > 0 && !hidden && (
        <div className="px-4 pb-6">
          <ConversationMessageStack
            key={conversationKey}
            messages={messages}
            myEmails={myEmails}
            allowExternalImages={allowExternalImages}
          />
        </div>
      )}
    </>
  );
}

'use client';

import { MailMessage, MailMessageMetadata } from '@/types';

export type MailActionType =
  | 'delete'
  | 'delete-permanent'
  | 'archive'
  | 'move-to'
  | 'copy-to'
  | 'categorize'
  | 'report-junk'
  | 'report-phishing'
  | 'report-concern'
  | 'block-sender'
  | 'block-domain'
  | 'allow-sender'
  | 'mute-conversation'
  | 'snooze'
  | 'reply'
  | 'reply-all'
  | 'forward'
  | 'toggle-read'
  | 'mark-read'
  | 'mark-unread'
  | 'toggle-flag'
  | 'toggle-important'
  | 'set-flag-due'
  | 'toggle-pin'
  | 'find-conversation'
  | 'find-from-sender'
  | 'create-task'
  | 'add-contact'
  | 'export-eml'
  | 'view-source'
  | 'undo'
  | 'deselect';

export interface MailActionEventDetail {
  action: MailActionType;
  /** Optional specific target email or email ID (if omitted, listener falls back to active selection or selectedMailId in store) */
  targetEmailId?: string;
  targetEmail?: MailMessage | MailMessageMetadata | null;
  targetFolderId?: string;
  targetEmails?: MailMessageMetadata[];
  /** Additional arguments such as target folder ID and display name */
  folderId?: string;
  folderName?: string;
  /** Category name or tag (e.g. 'Blue category', 'Green category') */
  category?: string | null;
  /** Due date label or timeline (e.g. 'Today', 'Tomorrow', 'This week') */
  dueDateLabel?: string;
  /** Snooze duration or date string */
  snoozeUntil?: string;
  /** Sender address for block / allow */
  senderAddress?: string;
}

export const MAIL_ACTION_EVENT = 'airsend:mail-action';

/**
 * Dispatches a mail action event that will be captured by the central mail action listener.
 */
export function dispatchMailAction(detail: MailActionEventDetail): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<MailActionEventDetail>(MAIL_ACTION_EVENT, { detail })
    );
  }
}

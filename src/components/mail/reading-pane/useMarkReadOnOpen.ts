'use client';

import { useEffect } from 'react';
import { useMailStore } from '@/stores';
import { messageKey } from '@/lib/messageKey';
import type { MailMessageMetadata } from '@/types';

/** Long enough to skip a message the pane only shows while a link or folder change settles. */
const SETTLE_MS = 300;

/**
 * Marks the message in the reading pane as read, here and on the server,
 * however it was opened: a click, a link, a notification, All Inboxes, or
 * "open the next item" after a delete.
 *
 * Runs once per opened message, so marking it unread while it is open sticks.
 */
export function useMarkReadOnOpen(
  email: Pick<MailMessageMetadata, 'id' | 'folderId' | 'isRead'> | undefined,
  isShown: boolean
): void {
  const key = email && isShown ? messageKey(email.folderId, email.id) : null;

  useEffect(() => {
    if (!key || !email || email.isRead) return;
    const { id, folderId } = email;
    const timer = setTimeout(() => useMailStore.getState().markOpened([{ id, folderId }]), SETTLE_MS);
    return () => clearTimeout(timer);
    // Only opening counts: a later change of isRead is the user's own choice.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

'use client';

import { useMemo } from 'react';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { findRegisteredSpecialFolder } from '@/lib/folders';
import type { MailMessage, MailMessageMetadata } from '@/types';
import { conversationMessageKey, useConversationThread } from './useConversationThread';

type Message = MailMessage | MailMessageMetadata;

/** The other messages of the open message's conversation, filtered and ordered per settings. */
export function useConversationHistory(email: Message | undefined) {
  const conversation = useConversationThread(email);
  const messageOrder = useGeneralSettingsStore((s) => s.messageOrder);
  const showDeletedItems = useGeneralSettingsStore((s) => s.showDeletedItems);
  const currentKey = email ? conversationMessageKey(email) : '';

  const history = useMemo(() => {
    if (!email) return [];
    return conversation.messages
      .filter((m) => {
        if (conversationMessageKey(m) === currentKey || (m.id === email.id && m.folderId === email.folderId)) return false;
        if (showDeletedItems) return true;
        const trashId = findRegisteredSpecialFolder('Trash', m.accountId)?.id;
        return !((trashId && m.folderId === trashId) || (m as { isDeleted?: boolean }).isDeleted);
      })
      .sort((a, b) => {
        const diff = new Date(a.date).getTime() - new Date(b.date).getTime();
        return messageOrder === 'newestOnTop' ? -diff : diff;
      });
  }, [conversation.messages, currentKey, email, messageOrder, showDeletedItems]);

  return { history, currentKey };
}

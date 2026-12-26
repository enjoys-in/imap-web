'use client';

import { useMemo } from 'react';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { useAccountSettingsStore } from '@/stores/useAccountSettingsStore';
import { useMailStore } from '@/stores';
import { useSession } from '@/components/providers/SessionProvider';
import { getUserEmails } from '@/lib/recipientUtils';
import { Conversation, formatParticipants, groupConversations } from '@/lib/conversations';
import { MailMessage, MailMessageMetadata } from '@/types';
import { useServerThreadIds } from './useServerThreadIds';

type ListEmail = MailMessageMetadata | MailMessage;

export interface ConversationRow {
  conversation: Conversation<ListEmail>;
  /** The latest message, with read / flag / attachment state aggregated over the conversation. */
  row: ListEmail;
  /** "Alice, Bob, me" — only set for multi-message conversations. */
  senderLabel?: string;
  /** Other messages, newest first, shown when the row is expanded. */
  others: ListEmail[];
  memberIds: string[];
}

/** True when the user wants conversations: the global switch and the account's threading mode. */
export function useConversationViewEnabled(): boolean {
  const globalOn = useGeneralSettingsStore((s) => s.emailThreading ?? true);
  const accountId = useMailStore((s) => s.selectedAccountId);
  const mode = useAccountSettingsStore((s) => s.settingsByAccount[accountId]?.appearance.threadingMode);
  return globalOn && mode !== 'unthreaded';
}

export function useConversationRows(emails: readonly ListEmail[], enabled: boolean): ConversationRow[] {
  const { account, accounts } = useSession();
  const myEmails = useMemo(() => getUserEmails(account?.email, accounts), [account?.email, accounts]);
  const folderId = useMailStore((s) => s.selectedFolderId);
  // The server's conversation ids join messages the loaded rows alone cannot link.
  const serverThreadIds = useServerThreadIds(folderId, enabled);

  return useMemo(() => {
    // Server ids are used for grouping only: rows keep their own threadId,
    // which other code uses to look conversations up in the local cache.
    const originals = new Map<ListEmail, ListEmail>();
    const threaded =
      serverThreadIds.size === 0
        ? emails
        : emails.map((email) => {
            const threadId = email.folderId === folderId ? serverThreadIds.get(email.id) : undefined;
            if (!threadId) return email;
            const copy = { ...email, threadId };
            originals.set(copy, email);
            return copy;
          });
    const restore = (email: ListEmail) => originals.get(email) ?? email;
    const conversations: Conversation<ListEmail>[] = enabled
      ? groupConversations(threaded).map((c) =>
          originals.size === 0 ? c : { ...c, members: c.members.map(restore), latest: restore(c.latest) }
        )
      : emails.map((email) => ({
          key: email.id,
          members: [email],
          latest: email,
          count: 1,
          unreadCount: email.isRead ? 0 : 1,
          isFlagged: email.isFlagged,
          hasAttachments: email.hasAttachments,
          participants: [],
        }));

    return conversations.map((conversation) => {
      const { latest, count } = conversation;
      const row: ListEmail =
        count > 1
          ? {
              ...latest,
              isRead: conversation.unreadCount === 0,
              isFlagged: conversation.isFlagged,
              hasAttachments: conversation.hasAttachments,
              isThread: true,
              threadCount: count,
            }
          : latest;
      return {
        conversation,
        row,
        senderLabel: count > 1 ? formatParticipants(conversation.participants, myEmails) : undefined,
        others: conversation.members.filter((m) => m.id !== latest.id).reverse(),
        memberIds: conversation.members.map((m) => m.id),
      };
    });
  }, [emails, enabled, myEmails, serverThreadIds, folderId]);
}

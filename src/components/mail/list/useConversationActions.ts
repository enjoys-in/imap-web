'use client';

import { useCallback, useState } from 'react';
import { useMailStore } from '@/stores';
import { dispatchMailAction } from '@/lib/events/mailActionEvents';
import type { MailMessage, MailMessageMetadata } from '@/types';

type ListEmail = MailMessageMetadata | MailMessage;

/** Expand state and whole-conversation actions for the conversation list. */
export function useConversationActions() {
  const selectAllIds = useMailStore((s) => s.selectAllIds);
  const markAsRead = useMailStore((s) => s.markAsRead);
  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(() => new Set());

  const toggleExpanded = useCallback((key: string) => {
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  /** Checking a conversation row checks (or clears) every message in it. */
  const toggleChecked = useCallback(
    (memberIds: string[], allChecked: boolean) => {
      const current = useMailStore.getState().selectedIds;
      const members = new Set(memberIds);
      selectAllIds(allChecked ? current.filter((id) => !members.has(id)) : Array.from(new Set([...current, ...memberIds])));
    },
    [selectAllIds]
  );

  const markRead = useCallback(
    (memberIds: string[], isRead: boolean) => {
      const byId = new Map(useMailStore.getState().localEmails.map((e) => [e.id, e]));
      for (const id of memberIds) if (byId.get(id)?.isRead !== isRead) markAsRead(id, isRead);
    },
    [markAsRead]
  );

  /** Deletes the whole conversation through the dispatcher (bulk confirm + Undo). */
  const remove = useCallback(
    (members: ListEmail[]) => {
      selectAllIds(members.map((m) => m.id));
      dispatchMailAction({ action: 'delete' });
    },
    [selectAllIds]
  );

  return { expandedKeys, toggleExpanded, toggleChecked, markRead, remove };
}

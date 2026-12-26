'use client';

import { useEffect, useMemo, useState } from 'react';
import { useMailStore } from '@/stores';
import { emailsApi } from '@/lib/api';
import { findConversationMembers } from '@/lib/conversations';
import { MailMessage, MailMessageMetadata } from '@/types';

type AnyMessage = MailMessage | MailMessageMetadata;

/** Identity that survives the same message arriving from the list, IDB and /threads. */
export function conversationMessageKey(message: AnyMessage): string {
  const header = message.messageIdHeader?.trim().replace(/^<|>$/g, '').toLowerCase();
  return header || `${message.folderId}\u0000${message.id}`;
}

function dateOf(message: AnyMessage): number {
  const time = new Date(message.date).getTime();
  return Number.isNaN(time) ? 0 : time;
}

/** Later sources win, but keep a body a previous copy already had. */
function merge(...lists: AnyMessage[][]): AnyMessage[] {
  const byKey = new Map<string, AnyMessage>();
  for (const list of lists) {
    for (const message of list) {
      const key = conversationMessageKey(message);
      const previous = byKey.get(key);
      byKey.set(key, previous ? { ...previous, ...message } : message);
    }
  }
  return [...byKey.values()].sort((a, b) => dateOf(a) - dateOf(b));
}

export interface ConversationThreadState {
  /** Whole conversation including `email`, oldest first. */
  messages: AnyMessage[];
  /** 'native' | 'server' | 'headers' from the server, or 'local' when offline / unavailable. */
  source: string;
  isLoading: boolean;
}

/**
 * The conversation `email` belongs to: loaded messages and the IDB cache
 * right away, then the server's full conversation (folder + Sent) from
 * GET /threads/:uid when reachable.
 */
export function useConversationThread(email: AnyMessage | null | undefined): ConversationThreadState {
  const localEmails = useMailStore((s) => s.localEmails);
  const [cached, setCached] = useState<{ forKey: string; list: AnyMessage[] }>({ forKey: '', list: [] });
  const [server, setServer] = useState<{ forKey: string; list: AnyMessage[]; source: string } | null>(null);
  const [settledKey, setSettledKey] = useState('');

  const emailKey = email ? `${email.folderId}\u0000${email.id}` : '';
  const local = useMemo(
    () => (email ? findConversationMembers(email as MailMessageMetadata, localEmails as MailMessageMetadata[]) : []),
    [email, localEmails]
  );

  const threadId = email?.threadId;
  useEffect(() => {
    if (!threadId || !emailKey) return;
    let cancelled = false;
    emailsApi.getThreadMessages(threadId).then((list) => {
      if (!cancelled) setCached({ forKey: emailKey, list });
    }).catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [threadId, emailKey]);

  const uid = email?.uid;
  const folderId = email?.folderId;
  const accountId = email?.accountId;
  const id = email?.id;
  useEffect(() => {
    if (!id || !folderId || !emailKey) return;
    let cancelled = false;
    emailsApi
      .getServerConversation({ id, uid: uid as number, folderId, accountId: accountId || '' })
      .then((result) => {
        if (cancelled) return;
        setServer(result ? { forKey: emailKey, list: result.messages, source: result.source } : null);
        setSettledKey(emailKey);
      });
    return () => {
      cancelled = true;
    };
  }, [id, uid, folderId, accountId, emailKey]);

  return useMemo(() => {
    if (!email) return { messages: [], source: 'local', isLoading: false };
    const fromCache = cached.forKey === emailKey ? cached.list : [];
    const fromServer = server?.forKey === emailKey ? server.list : [];
    // Local copies last: they carry optimistic flags and bodies already loaded.
    const messages = merge(fromCache, fromServer, local, [email]);
    return {
      messages,
      source: fromServer.length > 0 ? server!.source : 'local',
      isLoading: settledKey !== emailKey,
    };
  }, [email, emailKey, cached, server, local, settledKey]);
}

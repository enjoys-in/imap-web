'use client';

import { create } from 'zustand';
import type { MailMessageMetadata } from '@/types';
import { isArray, readPersisted, writePersisted } from '@/lib/storage/persisted';

const STORAGE_KEY = 'airsend_muted_threads';

type ThreadHeaders = Pick<MailMessageMetadata, 'subject'> &
  Partial<Pick<MailMessageMetadata, 'threadId' | 'messageIdHeader' | 'inReplyTo' | 'references'>>;

export interface MutedThread {
  id: string;
  subject: string;
  /** Message-IDs (normalized) and native thread ids that identify the conversation. */
  keys: string[];
  mutedAt: string;
}

const ID_PATTERN = /<[^<>\s]+>/g;

function normalize(id: string): string {
  return id.trim().replace(/^<|>$/g, '').toLowerCase();
}

/** Every identifier a message carries that links it to a conversation. */
export function conversationKeysOf(message: ThreadHeaders): string[] {
  const raw = message as unknown as Record<string, unknown>;
  const keys = new Set<string>();
  const add = (value: unknown) => {
    if (!value) return;
    const text = String(value);
    const ids = text.match(ID_PATTERN) ?? (text.includes('@') ? [text] : []);
    for (const id of ids) keys.add(`id:${normalize(id)}`);
  };
  add(message.messageIdHeader ?? raw.message_id);
  add(message.inReplyTo ?? raw.in_reply_to);
  add(message.references);
  if (message.threadId?.startsWith('thr-')) keys.add(`tid:${message.threadId}`);
  return [...keys];
}

interface MutedThreadsState {
  threads: MutedThread[];
  /** Mute the conversation these messages belong to. */
  mute: (messages: ThreadHeaders[]) => void;
  unmute: (id: string) => void;
  /** Replaces the list (the copy saved on the server). */
  replaceThreads: (threads: MutedThread[]) => void;
}

export const useMutedThreadsStore = create<MutedThreadsState>((set) => ({
  threads: readPersisted<MutedThread[]>(STORAGE_KEY, [], isArray),
  mute: (messages) =>
    set((state) => {
      const keys = [...new Set(messages.flatMap(conversationKeysOf))];
      if (keys.length === 0) return state;
      const existing = state.threads.find((t) => t.keys.some((k) => keys.includes(k)));
      const threads = existing
        ? state.threads.map((t) => (t === existing ? { ...t, keys: [...new Set([...t.keys, ...keys])] } : t))
        : [
            { id: `mute-${Date.now()}`, subject: messages[0]?.subject || '(No subject)', keys, mutedAt: new Date().toISOString() },
            ...state.threads,
          ];
      writePersisted(STORAGE_KEY, threads);
      return { threads };
    }),
  unmute: (id) =>
    set((state) => {
      const threads = state.threads.filter((t) => t.id !== id);
      writePersisted(STORAGE_KEY, threads);
      return { threads };
    }),
  replaceThreads: (threads) => {
    writePersisted(STORAGE_KEY, threads);
    set({ threads });
  },
}));

/** True when the message replies into (or belongs to) a muted conversation. Usable outside React. */
export function isMessageMuted(message: ThreadHeaders): boolean {
  const { threads } = useMutedThreadsStore.getState();
  if (threads.length === 0) return false;
  const keys = conversationKeysOf(message);
  return threads.some((t) => t.keys.some((k) => keys.includes(k)));
}

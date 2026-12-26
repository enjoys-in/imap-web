'use client';

import { create } from 'zustand';
import { readPersisted, writePersisted } from '@/lib/storage/persisted';

const STORAGE_KEY = 'airsend_sender_screener_v1';
const MAX_MESSAGES_PER_SENDER = 20;

/** A message from a screened sender (it stays in the Inbox until a decision is made). */
export interface ScreenedMessage {
  id: string;
  folderId: string;
  accountId: string;
  subject: string;
  date: string;
}

export interface ScreenedSender {
  /** Lower-cased address. */
  address: string;
  name: string;
  firstSeenAt: string;
  messages: ScreenedMessage[];
}

export interface ScreenerPersisted {
  enabled: boolean;
  queue: ScreenedSender[];
  /** Senders already decided on (allowed or routed); never screened again. */
  decided: string[];
}

interface SenderScreenerState extends ScreenerPersisted {
  setEnabled: (enabled: boolean) => void;
  /** Adds a message from an unknown sender to the queue. */
  enqueue: (sender: { address: string; name: string }, message: ScreenedMessage) => void;
  /** Takes a sender off the queue and remembers the decision; returns its queued entry. */
  resolve: (address: string) => ScreenedSender | undefined;
  /** Removes a single message (e.g. it was deleted elsewhere). */
  dropMessage: (messageId: string) => void;
  /** Replaces the whole screener state (the copy saved on the server). */
  replaceAll: (state: ScreenerPersisted) => void;
}

function load(): ScreenerPersisted {
  const stored = readPersisted<Partial<ScreenerPersisted>>(STORAGE_KEY, {});
  return {
    enabled: stored.enabled === true,
    queue: Array.isArray(stored.queue) ? stored.queue : [],
    decided: Array.isArray(stored.decided) ? stored.decided : [],
  };
}

export const useSenderScreenerStore = create<SenderScreenerState>((set, get) => {
  const commit = (patch: Partial<ScreenerPersisted>) => {
    const { enabled, queue, decided } = { ...get(), ...patch };
    writePersisted(STORAGE_KEY, { enabled, queue, decided });
    set(patch);
  };

  return {
    ...load(),

    setEnabled: (enabled) => commit({ enabled }),

    enqueue: (sender, message) => {
      const address = sender.address.trim().toLowerCase();
      const queue = get().queue;
      const existing = queue.find((s) => s.address === address);
      if (existing?.messages.some((m) => m.id === message.id && m.folderId === message.folderId)) return;
      const next = existing
        ? queue.map((s) =>
            s === existing ? { ...s, messages: [message, ...s.messages].slice(0, MAX_MESSAGES_PER_SENDER) } : s
          )
        : [{ address, name: sender.name || address, firstSeenAt: new Date().toISOString(), messages: [message] }, ...queue];
      commit({ queue: next });
    },

    resolve: (address) => {
      const key = address.trim().toLowerCase();
      const entry = get().queue.find((s) => s.address === key);
      commit({
        queue: get().queue.filter((s) => s.address !== key),
        decided: get().decided.includes(key) ? get().decided : [...get().decided, key],
      });
      return entry;
    },

    dropMessage: (messageId) =>
      commit({
        queue: get()
          .queue.map((s) => ({ ...s, messages: s.messages.filter((m) => m.id !== messageId) }))
          .filter((s) => s.messages.length > 0),
      }),

    replaceAll: ({ enabled, queue, decided }) => commit({ enabled, queue, decided }),
  };
});

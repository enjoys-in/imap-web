'use client';

import { create } from 'zustand';
import { isArray, readPersisted, writePersisted } from '@/lib/storage/persisted';

const STORAGE_KEY = 'airsend_follow_ups';

/** A sent message we're waiting on a reply to ("Remind me if no reply"). */
export interface FollowUp {
  id: string;
  /** Message-ID header of the sent message (normalized, no brackets). */
  messageId: string;
  subject: string;
  to: string;
  accountId: string;
  sentAt: string;
  /** ISO time to nudge if no reply has arrived. */
  remindAt: string;
  /** Set once a reply is detected. */
  repliedAt?: string;
  /** Set once the overdue nudge was shown, so it fires once. */
  nudgedAt?: string;
}

interface FollowUpState {
  items: FollowUp[];
  track: (input: Omit<FollowUp, 'id' | 'repliedAt' | 'nudgedAt'>) => void;
  patch: (id: string, patch: Partial<FollowUp>) => void;
  remove: (id: string) => void;
}

function persist(items: FollowUp[]) {
  writePersisted(STORAGE_KEY, items);
  return { items };
}

export const normalizeMessageId = (id: string) => id.trim().replace(/^<|>$/g, '').toLowerCase();

export const useFollowUpStore = create<FollowUpState>((set) => ({
  items: readPersisted<FollowUp[]>(STORAGE_KEY, [], isArray),
  track: (input) =>
    set((state) => {
      const messageId = normalizeMessageId(input.messageId);
      if (!messageId) return state;
      const rest = state.items.filter((i) => i.messageId !== messageId);
      return persist([{ ...input, messageId, id: `fu-${Date.now()}` }, ...rest]);
    }),
  patch: (id, patch) => set((state) => persist(state.items.map((i) => (i.id === id ? { ...i, ...patch } : i)))),
  remove: (id) => set((state) => persist(state.items.filter((i) => i.id !== id))),
}));

/** Follow-ups still waiting, overdue first. */
export function selectWaiting(items: FollowUp[], now = Date.now()) {
  return items
    .filter((i) => !i.repliedAt)
    .map((i) => ({ ...i, overdue: new Date(i.remindAt).getTime() <= now }))
    .sort((a, b) => Number(b.overdue) - Number(a.overdue) || a.remindAt.localeCompare(b.remindAt));
}

'use client';

import { create } from 'zustand';
import { messageKey } from '@/lib/messageKey';

const STORAGE_KEY = 'airsend_verified_messages';
const MAX_ENTRIES = 5000;

/**
 * Messages the server found DMARC-aligned by its own DKIM check when they were
 * opened (GET /fetch-email-body `dmarcVerified`). The list has no such check,
 * so it shows the verified tick for these once they have been opened. Kept per
 * device, newest last, at most MAX_ENTRIES.
 */
interface VerifiedSendersState {
  keys: Set<string>;
  record: (folderId: string, messageId: string, verified: boolean) => void;
}

function load(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return new Set(Array.isArray(parsed) ? parsed.filter((k): k is string => typeof k === 'string') : []);
  } catch {
    return new Set();
  }
}

function persist(keys: Set<string>): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...keys].slice(-MAX_ENTRIES)));
  } catch {
    // Storage full or blocked: the tick still shows for this session.
  }
}

export const useVerifiedSendersStore = create<VerifiedSendersState>((set, get) => ({
  keys: load(),
  record: (folderId, messageId, verified) => {
    const key = messageKey(folderId, messageId);
    const current = get().keys;
    if (current.has(key) === verified) return;
    const next = new Set(current);
    if (verified) next.add(key);
    else next.delete(key);
    persist(next);
    set({ keys: next });
  },
}));

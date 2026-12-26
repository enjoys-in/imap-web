'use client';

import { create } from 'zustand';
import type { MailMessageMetadata } from '@/types';
import { isArray, readPersisted, writePersisted } from '@/lib/storage/persisted';

const STORAGE_KEY = 'airsend_snoozed';

export interface SnoozedItem {
  /** Message id within its folder. */
  id: string;
  folderId: string;
  accountId: string;
  /** ISO wake time. */
  until: string;
  /** The keyword currently on the server message. */
  keyword: string;
  /** Enough of the message to list it while it's hidden. */
  message: Pick<MailMessageMetadata, 'id' | 'subject' | 'fromName' | 'fromAddress' | 'date' | 'preview' | 'folderId' | 'accountId' | 'uid'>;
  snoozedAt: string;
}

interface SnoozeState {
  items: SnoozedItem[];
  upsert: (item: SnoozedItem) => void;
  remove: (id: string, folderId: string) => void;
}

const same = (a: Pick<SnoozedItem, 'id' | 'folderId'>, id: string, folderId: string) => a.id === id && a.folderId === folderId;

export const useSnoozeStore = create<SnoozeState>((set) => ({
  items: readPersisted<SnoozedItem[]>(STORAGE_KEY, [], isArray),
  upsert: (item) =>
    set((state) => {
      const items = [item, ...state.items.filter((i) => !same(i, item.id, item.folderId))].sort((a, b) =>
        a.until.localeCompare(b.until)
      );
      writePersisted(STORAGE_KEY, items);
      return { items };
    }),
  remove: (id, folderId) =>
    set((state) => {
      const items = state.items.filter((i) => !same(i, id, folderId));
      writePersisted(STORAGE_KEY, items);
      return { items };
    }),
}));

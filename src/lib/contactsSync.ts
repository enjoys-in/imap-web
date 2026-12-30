'use client';

import { create } from 'zustand';
import { syncCardDavContacts } from '@/lib/api/handlers/contacts';
import { useContactsStore } from '@/stores/useContactsStore';
import { useToastStore } from '@/stores/useToastStore';

/**
 * Contacts from the CalDev address book (CardDAV, read over JMAP Contacts):
 * on request (People, the contacts panel, Settings > Contacts) and on the
 * schedule in Settings > Contacts. The server wins for its own contacts.
 */
interface ContactsSyncState {
  isSyncing: boolean;
  /** Last successful sync, ms; null before the first one in this session. */
  lastSyncedAt: number | null;
  /** With a toast. */
  syncNow: () => Promise<void>;
  /** Quiet. Each tab keeps its own copy of the address book, so each syncs. */
  syncInBackground: () => Promise<void>;
}

let running: Promise<boolean> | null = null;

/** One sync at a time; true when the server answered with its address book. */
function pull(): Promise<boolean> {
  running ??= (async () => {
    useContactsSyncStore.setState({ isSyncing: true });
    try {
      const res = await syncCardDavContacts();
      const contacts = useContactsStore.getState();
      if (res.supported) {
        contacts.applyServerContacts(res.contacts);
        useContactsSyncStore.setState({ lastSyncedAt: Date.now() });
      }
      contacts.setSyncMeta(res.message);
      return res.supported;
    } finally {
      useContactsSyncStore.setState({ isSyncing: false });
      running = null;
    }
  })();
  return running;
}

export const useContactsSyncStore = create<ContactsSyncState>(() => ({
  isSyncing: false,
  lastSyncedAt: null,

  syncNow: async () => {
    const supported = await pull().catch(() => false);
    const message = useContactsStore.getState().lastSyncMessage || '';
    useToastStore.getState().addToast(
      supported
        ? { title: 'Contacts synced', description: message, type: 'success' }
        : { title: 'Contacts not synced', description: message || 'The contacts server could not be reached.', type: 'info' }
    );
  },

  syncInBackground: async () => {
    await pull().catch(() => undefined);
  },
}));

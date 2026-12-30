'use client';

import { create } from 'zustand';
import type { ContactRecord } from '@/lib/vcard';

const STORAGE_KEY = 'airsend_contacts_v1';

interface ContactsState {
  contacts: ContactRecord[];
  groups: string[];
  lastSyncedAt: string | null;
  lastSyncMessage: string | null;
  addContact: (contact: Omit<ContactRecord, 'id' | 'updatedAt'>) => ContactRecord;
  updateContact: (id: string, patch: Partial<ContactRecord>) => void;
  deleteContact: (id: string) => void;
  toggleStar: (id: string) => void;
  addGroup: (name: string) => void;
  deleteGroup: (name: string) => void;
  importContacts: (incoming: ContactRecord[]) => { added: number; updated: number };
  mergeDuplicates: () => number;
  setSyncMeta: (message: string) => void;
  /**
   * The server's full address book (CardDAV / JMAP Contacts) replaces what was
   * synced before: a server contact's fields win, one deleted on the server
   * goes, and a local contact with the same address becomes the server's (it
   * keeps its star). Contacts only on this device stay.
   */
  applyServerContacts: (server: ContactRecord[]) => { added: number; updated: number; removed: number };
}

const isServerContact = (c: ContactRecord) => c.source === 'carddav' || c.id.startsWith('carddav-');
const emailKey = (c: ContactRecord) => c.email.trim().toLowerCase();

function load() {
  const fallback = {
    contacts: [] as ContactRecord[],
    groups: ['Work', 'Personal', 'VIP'] as string[],
    lastSyncedAt: null as string | null,
    lastSyncMessage: null as string | null,
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const p = JSON.parse(raw);
    return {
      contacts: Array.isArray(p.contacts) ? p.contacts : [],
      groups: Array.isArray(p.groups) && p.groups.length ? p.groups : fallback.groups,
      lastSyncedAt: typeof p.lastSyncedAt === 'string' ? p.lastSyncedAt : null,
      lastSyncMessage: typeof p.lastSyncMessage === 'string' ? p.lastSyncMessage : null,
    };
  } catch {
    return fallback;
  }
}

function save(state: ContactsState) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        contacts: state.contacts,
        groups: state.groups,
        lastSyncedAt: state.lastSyncedAt,
        lastSyncMessage: state.lastSyncMessage,
      })
    );
  } catch {}
}

export const useContactsStore = create<ContactsState>((set) => ({
  ...load(),

  addContact: (data) => {
    const record: ContactRecord = {
      ...data,
      id: `cnt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      email: data.email.trim().toLowerCase(),
      updatedAt: new Date().toISOString(),
    };
    set((s) => {
      const contacts = [record, ...s.contacts];
      const groups = Array.from(new Set([...s.groups, ...(record.groups || [])]));
      const next = { ...s, contacts, groups };
      save(next);
      return { contacts, groups };
    });
    return record;
  },

  updateContact: (id, patch) => {
    set((s) => {
      const contacts = s.contacts.map((c) =>
        c.id === id ? { ...c, ...patch, updatedAt: new Date().toISOString() } : c
      );
      const next = { ...s, contacts };
      save(next);
      return { contacts };
    });
  },

  deleteContact: (id) => {
    set((s) => {
      const contacts = s.contacts.filter((c) => c.id !== id);
      save({ ...s, contacts });
      return { contacts };
    });
  },

  toggleStar: (id) => {
    set((s) => {
      const contacts = s.contacts.map((c) =>
        c.id === id ? { ...c, starred: !c.starred } : c
      );
      save({ ...s, contacts });
      return { contacts };
    });
  },

  addGroup: (name) => {
    const clean = name.trim();
    if (!clean) return;
    set((s) => {
      if (s.groups.includes(clean)) return s;
      const groups = [...s.groups, clean];
      save({ ...s, groups });
      return { groups };
    });
  },

  deleteGroup: (name) => {
    set((s) => {
      const groups = s.groups.filter((g) => g !== name);
      const contacts = s.contacts.map((c) => ({
        ...c,
        groups: c.groups.filter((g) => g !== name),
      }));
      save({ ...s, groups, contacts });
      return { groups, contacts };
    });
  },

  importContacts: (incoming) => {
    let added = 0;
    let updated = 0;
    set((s) => {
      const byEmail = new Map<string, ContactRecord>(
        s.contacts.map((c) => [c.email.toLowerCase(), c])
      );
      const groupSet = new Set(s.groups);

      for (const rec of incoming) {
        const key = rec.email.trim().toLowerCase();
        if (!key) continue;
        rec.groups?.forEach((g) => groupSet.add(g));
        const existing = byEmail.get(key);
        if (existing) {
          byEmail.set(key, {
            ...existing,
            name: existing.name || rec.name,
            phone: existing.phone || rec.phone,
            company: existing.company || rec.company,
            birthday: existing.birthday || rec.birthday,
            notes: existing.notes || rec.notes,
            groups: Array.from(new Set([...(existing.groups || []), ...(rec.groups || [])])),
          });
          updated += 1;
        } else {
          byEmail.set(key, { ...rec, email: key });
          added += 1;
        }
      }

      const contacts = Array.from(byEmail.values());
      const groups = Array.from(groupSet);
      save({ ...s, contacts, groups });
      return { contacts, groups };
    });
    return { added, updated };
  },

  mergeDuplicates: () => {
    let removed = 0;
    set((s) => {
      const byEmail = new Map<string, ContactRecord>();
      for (const c of s.contacts) {
        const key = c.email.trim().toLowerCase();
        const prev = byEmail.get(key);
        if (!prev) {
          byEmail.set(key, c);
        } else {
          removed += 1;
          byEmail.set(key, {
            ...prev,
            name: prev.name || c.name,
            phone: prev.phone || c.phone,
            company: prev.company || c.company,
            birthday: prev.birthday || c.birthday,
            notes: [prev.notes, c.notes].filter(Boolean).join('\n') || undefined,
            groups: Array.from(new Set([...prev.groups, ...c.groups])),
            starred: prev.starred || c.starred,
          });
        }
      }
      const contacts = Array.from(byEmail.values());
      save({ ...s, contacts });
      return { contacts };
    });
    return removed;
  },

  applyServerContacts: (server) => {
    let added = 0;
    let updated = 0;
    let removed = 0;
    set((s) => {
      const serverIds = new Set(server.map((c) => c.id));
      const serverEmails = new Set(server.map(emailKey));
      const previous = new Map(s.contacts.map((c) => [c.id, c]));
      const starredEmails = new Set(s.contacts.filter((c) => c.starred).map(emailKey));

      const kept = s.contacts.filter((c) => {
        if (serverIds.has(c.id)) return false; // replaced below
        if (isServerContact(c)) {
          removed += 1; // deleted on the server
          return false;
        }
        return !serverEmails.has(emailKey(c)); // a local copy of a server contact
      });
      const fromServer = server.map((c) => {
        const before = previous.get(c.id);
        if (before) updated += 1;
        else added += 1;
        return { ...c, starred: before?.starred ?? starredEmails.has(emailKey(c)) };
      });

      const contacts = [...fromServer, ...kept];
      const groups = Array.from(new Set([...s.groups, ...server.flatMap((c) => c.groups || [])]));
      save({ ...s, contacts, groups });
      return { contacts, groups };
    });
    return { added, updated, removed };
  },

  setSyncMeta: (message) => {
    const lastSyncedAt = new Date().toISOString();
    set((s) => {
      save({ ...s, lastSyncedAt, lastSyncMessage: message });
      return { lastSyncedAt, lastSyncMessage: message };
    });
  },
}));

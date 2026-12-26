'use client';

import { create } from 'zustand';
import { readPersisted, writePersisted } from '@/lib/storage/persisted';
import { normalizeSenderEntry } from '@/lib/mailFilters/junkMatcher';

const STORAGE_KEY = 'airsend_junk_filter_v1';

export type BlockedSenderAction = 'junk' | 'delete';

export interface JunkFilterSettings {
  /** Addresses, "@domain" or "domain" entries whose mail is junked on arrival. */
  blockedSenders: string[];
  /** Addresses or domains that are never junked or screened. */
  safeSenders: string[];
  /** Treat everyone in People as a safe sender. */
  trustContacts: boolean;
  /** Junk everything that is not from a safe sender (or contact, if trusted). */
  safeSendersOnly: boolean;
  /** Where mail from blocked senders goes. */
  blockedAction: BlockedSenderAction;
}

interface JunkFilterState extends JunkFilterSettings {
  /** Returns false when the entry is not an address or domain. */
  addBlocked: (entry: string) => boolean;
  removeBlocked: (entry: string) => void;
  addSafe: (entry: string) => boolean;
  removeSafe: (entry: string) => void;
  update: (patch: Partial<Pick<JunkFilterSettings, 'trustContacts' | 'safeSendersOnly' | 'blockedAction'>>) => void;
  /** Replaces every setting (the copy saved on the server). */
  replaceAll: (settings: JunkFilterSettings) => void;
}

const DEFAULTS: JunkFilterSettings = {
  blockedSenders: [],
  safeSenders: [],
  trustContacts: true,
  safeSendersOnly: false,
  blockedAction: 'junk',
};

function load(): JunkFilterSettings {
  const stored = readPersisted<Partial<JunkFilterSettings>>(STORAGE_KEY, {});
  return {
    ...DEFAULTS,
    ...stored,
    blockedSenders: Array.isArray(stored.blockedSenders) ? stored.blockedSenders : [],
    safeSenders: Array.isArray(stored.safeSenders) ? stored.safeSenders : [],
  };
}

export const settingsOf = (s: JunkFilterSettings): JunkFilterSettings => ({
  blockedSenders: s.blockedSenders,
  safeSenders: s.safeSenders,
  trustContacts: s.trustContacts,
  safeSendersOnly: s.safeSendersOnly,
  blockedAction: s.blockedAction,
});

export const useJunkFilterStore = create<JunkFilterState>((set, get) => {
  const commit = (patch: Partial<JunkFilterSettings>) => {
    const next = { ...settingsOf(get()), ...patch };
    writePersisted(STORAGE_KEY, next);
    set(patch);
  };

  /** Adding to one list takes the entry off the other. */
  const addTo = (list: 'blockedSenders' | 'safeSenders', raw: string): boolean => {
    const entry = normalizeSenderEntry(raw);
    if (!entry) return false;
    const other = list === 'blockedSenders' ? 'safeSenders' : 'blockedSenders';
    const state = get();
    commit({
      [list]: state[list].includes(entry) ? state[list] : [...state[list], entry].sort(),
      [other]: state[other].filter((e) => e !== entry),
    });
    return true;
  };

  return {
    ...load(),
    addBlocked: (entry) => addTo('blockedSenders', entry),
    removeBlocked: (entry) => commit({ blockedSenders: get().blockedSenders.filter((e) => e !== entry) }),
    addSafe: (entry) => addTo('safeSenders', entry),
    removeSafe: (entry) => commit({ safeSenders: get().safeSenders.filter((e) => e !== entry) }),
    update: (patch) => commit(patch),
    replaceAll: (settings) => commit(settingsOf({ ...DEFAULTS, ...settings })),
  };
});

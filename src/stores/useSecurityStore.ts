'use client';

import { create } from 'zustand';

export interface StoredSecurityKey {
  id: string;
  email: string;
  type: 'pgp' | 'smime';
  fingerprint: string;
  armored: string;
  addedAt: string;
}

const STORAGE_KEY = 'airsend_security_v1';

interface SecurityState {
  trustedImageSenders: string[];
  blockTrackingPixels: boolean;
  keys: StoredSecurityKey[];
  trustSender: (email: string) => void;
  untrustSender: (email: string) => void;
  setBlockTrackingPixels: (enabled: boolean) => void;
  replacePreferences: (next: Pick<SecurityState, 'trustedImageSenders' | 'blockTrackingPixels'>) => void;
  addKey: (key: StoredSecurityKey) => void;
  deleteKey: (id: string) => void;
}

function load() {
  const empty = {
    trustedImageSenders: [] as string[],
    blockTrackingPixels: true,
    keys: [] as StoredSecurityKey[],
  };
  if (typeof window === 'undefined') return empty;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return empty;
    const p = JSON.parse(raw);
    return {
      trustedImageSenders: Array.isArray(p.trustedImageSenders) ? p.trustedImageSenders : [],
      blockTrackingPixels: p.blockTrackingPixels !== false,
      keys: Array.isArray(p.keys) ? p.keys : [],
    };
  } catch {
    return empty;
  }
}

function save(s: SecurityState) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        trustedImageSenders: s.trustedImageSenders,
        blockTrackingPixels: s.blockTrackingPixels,
        keys: s.keys,
      })
    );
  } catch {}
}

export const useSecurityStore = create<SecurityState>((set) => ({
  ...load(),
  trustSender: (email) => {
    const norm = email.trim().toLowerCase();
    if (!norm) return;
    set((s) => {
      if (s.trustedImageSenders.includes(norm)) return s;
      const trustedImageSenders = [...s.trustedImageSenders, norm];
      save({ ...s, trustedImageSenders });
      return { trustedImageSenders };
    });
  },
  untrustSender: (email) => {
    const norm = email.trim().toLowerCase();
    set((s) => {
      const trustedImageSenders = s.trustedImageSenders.filter((x) => x !== norm);
      save({ ...s, trustedImageSenders });
      return { trustedImageSenders };
    });
  },
  setBlockTrackingPixels: (blockTrackingPixels) =>
    set((s) => {
      save({ ...s, blockTrackingPixels });
      return { blockTrackingPixels };
    }),
  replacePreferences: (next) => set((s) => { save({ ...s, ...next }); return next; }),
  addKey: (key) =>
    set((s) => {
      const keys = [key, ...s.keys];
      save({ ...s, keys });
      return { keys };
    }),
  deleteKey: (id) =>
    set((s) => {
      const keys = s.keys.filter((k) => k.id !== id);
      save({ ...s, keys });
      return { keys };
    }),
}));

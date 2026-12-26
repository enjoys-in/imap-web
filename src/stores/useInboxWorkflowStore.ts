'use client';

import { create } from 'zustand';
import type { InboxCategory } from '@/lib/mailClassifier';

export type SplitInboxTab = 'all' | InboxCategory;

export interface SavedSearchFolder {
  id: string;
  name: string;
  query: string;
}

const STORAGE_KEY = 'airsend_inbox_workflow_v1';

const DEFAULT_SMART_FOLDERS: SavedSearchFolder[] = [
  { id: 'sf-unread-att', name: 'Unread w/ Files', query: 'is:unread has:attachment' },
];

interface InboxWorkflowState {
  splitTab: SplitInboxTab;
  senderOverrides: Record<string, InboxCategory>;
  savedSearches: SavedSearchFolder[];
  setSplitTab: (tab: SplitInboxTab) => void;
  setSenderCategory: (email: string, category: InboxCategory) => void;
  addSavedSearch: (name: string, query: string) => void;
  removeSavedSearch: (id: string) => void;
}

function load() {
  const empty = {
    splitTab: 'all' as SplitInboxTab,
    senderOverrides: {} as Record<string, InboxCategory>,
    savedSearches: DEFAULT_SMART_FOLDERS,
  };
  if (typeof window === 'undefined') return empty;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return empty;
    const p = JSON.parse(raw);
    return {
      splitTab: (p.splitTab || 'all') as SplitInboxTab,
      senderOverrides: p.senderOverrides || {},
      savedSearches: Array.isArray(p.savedSearches) ? p.savedSearches : DEFAULT_SMART_FOLDERS,
    };
  } catch {
    return empty;
  }
}

function save(s: InboxWorkflowState) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        splitTab: s.splitTab,
        senderOverrides: s.senderOverrides,
        savedSearches: s.savedSearches,
      })
    );
  } catch {}
}

export const useInboxWorkflowStore = create<InboxWorkflowState>((set) => ({
  ...load(),
  setSplitTab: (splitTab) => set((s) => { save({ ...s, splitTab }); return { splitTab }; }),
  setSenderCategory: (email, category) =>
    set((s) => {
      const key = email.trim().toLowerCase();
      if (!key) return s;
      const senderOverrides = { ...s.senderOverrides, [key]: category };
      save({ ...s, senderOverrides });
      return { senderOverrides };
    }),
  addSavedSearch: (name, query) =>
    set((s) => {
      if (!query.trim()) return s;
      const savedSearches = [
        { id: `sf-${Date.now()}`, name: name.trim() || query.trim(), query: query.trim() },
        ...s.savedSearches,
      ];
      save({ ...s, savedSearches });
      return { savedSearches };
    }),
  removeSavedSearch: (id) =>
    set((s) => {
      const savedSearches = s.savedSearches.filter((x) => x.id !== id);
      save({ ...s, savedSearches });
      return { savedSearches };
    }),
}));

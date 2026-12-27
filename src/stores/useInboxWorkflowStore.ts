'use client';

import { create } from 'zustand';
import {
  BUILT_IN_TABS, CUSTOM_TABS_MAX, TAB_LABEL_MAX, normalizeSenderPattern,
  type CustomInboxTab, type CustomTabId, type InboxTabId, type InboxTabSettings, type SenderTabRules,
} from '@/lib/inboxTabs';

export type SplitInboxTab = 'all' | InboxTabId;

export interface SavedSearchFolder {
  id: string;
  name: string;
  query: string;
}

const STORAGE_KEY = 'airsend_inbox_workflow_v1';

export const DEFAULT_SMART_FOLDERS: SavedSearchFolder[] = [
  { id: 'sf-unread-att', name: 'Unread w/ Files', query: 'is:unread has:attachment' },
];

interface InboxWorkflowState {
  splitTab: SplitInboxTab;
  customTabs: CustomInboxTab[];
  senderOverrides: SenderTabRules;
  showTags: boolean;
  savedSearches: SavedSearchFolder[];
  setSplitTab: (tab: SplitInboxTab) => void;
  setSenderCategory: (pattern: string, tab: InboxTabId) => void;
  removeSenderRule: (pattern: string) => void;
  addTab: (label: string) => void;
  renameTab: (id: CustomTabId, label: string) => void;
  deleteTab: (id: CustomTabId) => void;
  setShowTags: (showTags: boolean) => void;
  replaceTabSettings: (settings: InboxTabSettings) => void;
  addSavedSearch: (name: string, query: string) => void;
  removeSavedSearch: (id: string) => void;
  replaceSavedSearches: (savedSearches: SavedSearchFolder[]) => void;
}

function load() {
  const empty = {
    splitTab: 'all' as SplitInboxTab,
    customTabs: [] as CustomInboxTab[],
    senderOverrides: {} as SenderTabRules,
    showTags: true,
    savedSearches: DEFAULT_SMART_FOLDERS,
  };
  if (typeof window === 'undefined') return empty;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return empty;
    const p = JSON.parse(raw);
    const customTabs: CustomInboxTab[] = Array.isArray(p.customTabs) ? p.customTabs : [];
    const known = [...BUILT_IN_TABS, ...customTabs].some((tab) => tab.id === p.splitTab);
    return {
      splitTab: (known ? p.splitTab : 'all') as SplitInboxTab,
      customTabs,
      senderOverrides: p.senderOverrides || {},
      showTags: p.showTags !== false,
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
        customTabs: s.customTabs,
        senderOverrides: s.senderOverrides,
        showTags: s.showTags,
        savedSearches: s.savedSearches,
      })
    );
  } catch {}
}

export const useInboxWorkflowStore = create<InboxWorkflowState>((set) => ({
  ...load(),
  setSplitTab: (splitTab) => set((s) => { save({ ...s, splitTab }); return { splitTab }; }),
  setSenderCategory: (pattern, tab) =>
    set((s) => {
      const key = normalizeSenderPattern(pattern) ?? pattern.trim().toLowerCase();
      if (!key) return s;
      const senderOverrides = { ...s.senderOverrides, [key]: tab };
      save({ ...s, senderOverrides });
      return { senderOverrides };
    }),
  removeSenderRule: (pattern) =>
    set((s) => {
      const senderOverrides = Object.fromEntries(
        Object.entries(s.senderOverrides).filter(([key]) => key !== pattern)
      ) as SenderTabRules;
      save({ ...s, senderOverrides });
      return { senderOverrides };
    }),
  addTab: (label) =>
    set((s) => {
      const name = label.trim().slice(0, TAB_LABEL_MAX);
      if (!name || s.customTabs.length >= CUSTOM_TABS_MAX) return s;
      const customTabs: CustomInboxTab[] = [...s.customTabs, { id: `custom-${crypto.randomUUID()}`, label: name }];
      save({ ...s, customTabs });
      return { customTabs };
    }),
  renameTab: (id, label) =>
    set((s) => {
      const name = label.trim().slice(0, TAB_LABEL_MAX);
      if (!name) return s;
      const customTabs = s.customTabs.map((tab) => (tab.id === id ? { ...tab, label: name } : tab));
      save({ ...s, customTabs });
      return { customTabs };
    }),
  deleteTab: (id) =>
    set((s) => {
      const customTabs = s.customTabs.filter((tab) => tab.id !== id);
      const senderOverrides = Object.fromEntries(
        Object.entries(s.senderOverrides).filter(([, tab]) => tab !== id)
      ) as SenderTabRules;
      const splitTab: SplitInboxTab = s.splitTab === id ? 'all' : s.splitTab;
      save({ ...s, customTabs, senderOverrides, splitTab });
      return { customTabs, senderOverrides, splitTab };
    }),
  setShowTags: (showTags) => set((s) => { save({ ...s, showTags }); return { showTags }; }),
  replaceTabSettings: ({ customTabs, senderRules, showTags }) =>
    set((s) => {
      const known = [...BUILT_IN_TABS, ...customTabs].some((tab) => tab.id === s.splitTab);
      const next = { customTabs, senderOverrides: senderRules, showTags, splitTab: known ? s.splitTab : ('all' as const) };
      save({ ...s, ...next });
      return next;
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
  replaceSavedSearches: (savedSearches) => set((s) => { save({ ...s, savedSearches }); return { savedSearches }; }),
  removeSavedSearch: (id) =>
    set((s) => {
      const savedSearches = s.savedSearches.filter((x) => x.id !== id);
      save({ ...s, savedSearches });
      return { savedSearches };
    }),
}));

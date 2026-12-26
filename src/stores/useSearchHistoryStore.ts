'use client';

import { create } from 'zustand';
import { useGeneralSettingsStore } from './useGeneralSettingsStore';

const STORAGE_KEY = 'airsend_search_history';
const MAX_ENTRIES = 15;

interface SearchHistoryState {
  /** Most recent first. */
  entries: string[];
  /** Remembers a query unless Settings > Search > "Keep search history" is off. */
  record: (query: string) => void;
  remove: (query: string) => void;
  clear: () => void;
}

function load(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter((q): q is string => typeof q === 'string').slice(0, MAX_ENTRIES) : [];
  } catch {
    return [];
  }
}

function persist(entries: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    if (entries.length) localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage disabled: history lasts for this session only.
  }
}

export const useSearchHistoryStore = create<SearchHistoryState>((set) => ({
  entries: load(),

  record: (query) => {
    const q = query.trim();
    if (q.length < 2 || !useGeneralSettingsStore.getState().saveSearchHistory) return;
    set((s) => {
      const entries = [q, ...s.entries.filter((e) => e.toLowerCase() !== q.toLowerCase())].slice(0, MAX_ENTRIES);
      persist(entries);
      return { entries };
    });
  },

  remove: (query) =>
    set((s) => {
      const entries = s.entries.filter((e) => e !== query);
      persist(entries);
      return { entries };
    }),

  clear: () => {
    persist([]);
    set({ entries: [] });
  },
}));

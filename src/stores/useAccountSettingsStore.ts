'use client';

import { create } from 'zustand';
import type { JsonObject } from '@/lib/preferences/mergePatch';
import type { PerAccountSettings } from '@/types/perAccountSettings';
import { getDefaultPerAccountSettings, normalizePerAccountSettings } from '@/lib/accountSettingsDefaults';

const STORAGE_KEY = 'airsend_per_account_settings';

type SettingsMap = Record<string, PerAccountSettings>;

interface AccountSettingsStoreState {
  settingsByAccount: SettingsMap;
  /** Stored settings for the account, or its defaults. Does not write. */
  getSettings: (accountId: string) => PerAccountSettings;
  updateCategory: <K extends Exclude<keyof PerAccountSettings, 'accountId'>>(
    accountId: string,
    category: K,
    updates: Partial<PerAccountSettings[K]>
  ) => void;
  saveFullSettings: (accountId: string, settings: PerAccountSettings | JsonObject) => void;
}

function loadPersistedSettings(): SettingsMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== 'object') return {};
    const out: SettingsMap = {};
    for (const [accountId, value] of Object.entries(parsed)) {
      out[accountId] = normalizePerAccountSettings(accountId, value);
    }
    return out;
  } catch {
    return {};
  }
}

function persistSettings(data: SettingsMap): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage full or disabled: settings stay for this session only.
  }
}

export const useAccountSettingsStore = create<AccountSettingsStoreState>((set, get) => ({
  settingsByAccount: loadPersistedSettings(),

  getSettings: (accountId) =>
    get().settingsByAccount[accountId] ?? getDefaultPerAccountSettings(accountId),

  updateCategory: (accountId, category, updates) => {
    set((state) => {
      const current = state.settingsByAccount[accountId] ?? getDefaultPerAccountSettings(accountId);
      const next: PerAccountSettings = { ...current, [category]: { ...current[category], ...updates } };
      const all = { ...state.settingsByAccount, [accountId]: next };
      persistSettings(all);
      return { settingsByAccount: all };
    });
  },

  saveFullSettings: (accountId, settings) => {
    set((state) => {
      const all = { ...state.settingsByAccount, [accountId]: normalizePerAccountSettings(accountId, settings) };
      persistSettings(all);
      return { settingsByAccount: all };
    });
  },
}));

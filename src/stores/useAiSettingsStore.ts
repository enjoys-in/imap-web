'use client';

import { create } from 'zustand';

const STORAGE_KEY = 'airsend_ai_settings_v1';

interface AiSettingsState {
  enabled: boolean;
  baseUrl: string;
  apiKey: string;
  model: string;
  update: (patch: Partial<Pick<AiSettingsState, 'enabled' | 'baseUrl' | 'apiKey' | 'model'>>) => void;
}

function load() {
  const empty = {
    enabled: false,
    baseUrl: 'https://api.openai.com/v1',
    apiKey: '',
    model: 'gpt-4o-mini',
  };
  if (typeof window === 'undefined') return empty;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return empty;
    const p = JSON.parse(raw);
    return {
      enabled: Boolean(p.enabled),
      baseUrl: typeof p.baseUrl === 'string' && p.baseUrl ? p.baseUrl : empty.baseUrl,
      apiKey: typeof p.apiKey === 'string' ? p.apiKey : '',
      model: typeof p.model === 'string' && p.model ? p.model : empty.model,
    };
  } catch {
    return empty;
  }
}

export const useAiSettingsStore = create<AiSettingsState>((set) => ({
  ...load(),
  update: (patch) =>
    set((s) => {
      const next = {
        enabled: patch.enabled ?? s.enabled,
        baseUrl: patch.baseUrl ?? s.baseUrl,
        apiKey: patch.apiKey ?? s.apiKey,
        model: patch.model ?? s.model,
      };
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {}
      }
      return next;
    }),
}));

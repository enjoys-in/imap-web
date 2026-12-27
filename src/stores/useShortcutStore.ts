'use client';

import { create } from 'zustand';
import { readPersisted, writePersisted } from '@/lib/storage/persisted';
import {
  DEFAULT_SHORTCUT_PRESET,
  isShortcutActionId,
  isShortcutPresetId,
  planAssignment,
  resolveBindings,
  toOverrides,
  type ShortcutActionId,
  type ShortcutAssignment,
  type ShortcutOverrides,
  type ShortcutPresetId,
} from '@/lib/shortcuts';

const STORAGE_KEY = 'airsend_keyboard_shortcuts';

interface PersistedShortcuts {
  preset: ShortcutPresetId;
  overrides: ShortcutOverrides;
}

function isPersisted(value: unknown): value is PersistedShortcuts {
  if (!value || typeof value !== 'object') return false;
  const { preset, overrides } = value as Record<string, unknown>;
  if (!isShortcutPresetId(preset) || !overrides || typeof overrides !== 'object') return false;
  return Object.entries(overrides).every(
    ([id, list]) => isShortcutActionId(id) && Array.isArray(list) && list.every((b) => typeof b === 'string')
  );
}

interface ShortcutState extends PersistedShortcuts {
  /** Switch preset; custom bindings are dropped so the preset applies as designed. */
  setPreset: (preset: ShortcutPresetId) => void;
  /** Bind keys to an action, resolving clashes with other actions. */
  assign: (assignment: ShortcutAssignment) => void;
  /** Remove one binding from an action (it may end up with none). */
  removeBinding: (actionId: ShortcutActionId, binding: string) => void;
  resetAction: (actionId: ShortcutActionId) => void;
  resetAll: () => void;
  replaceAll: (stored: unknown) => void;
}

const NO_CHANGES: PersistedShortcuts = { preset: DEFAULT_SHORTCUT_PRESET, overrides: {} };

const initial = readPersisted<PersistedShortcuts>(
  STORAGE_KEY,
  NO_CHANGES,
  isPersisted
);

export const useShortcutStore = create<ShortcutState>((set, get) => {
  const commit = (next: PersistedShortcuts) => {
    set(next);
    writePersisted(STORAGE_KEY, next);
  };

  return {
    ...initial,
    setPreset: (preset) => commit({ preset, overrides: {} }),
    assign: (assignment) => {
      const { preset, overrides } = get();
      const changes = planAssignment(resolveBindings(preset, overrides), assignment);
      commit({ preset, overrides: toOverrides(preset, overrides, changes) });
    },
    removeBinding: (actionId, binding) => {
      const { preset, overrides } = get();
      const current = resolveBindings(preset, overrides)[actionId];
      commit({ preset, overrides: toOverrides(preset, overrides, { [actionId]: current.filter((b) => b !== binding) }) });
    },
    resetAction: (actionId) => {
      const { preset, overrides } = get();
      const next = { ...overrides };
      delete next[actionId];
      commit({ preset, overrides: next });
    },
    resetAll: () => commit({ preset: get().preset, overrides: {} }),
    replaceAll: (stored) =>
      commit(isPersisted(stored) ? { preset: stored.preset, overrides: stored.overrides } : NO_CHANGES),
  };
});

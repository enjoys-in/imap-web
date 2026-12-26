'use client';

import { useMemo } from 'react';
import { resolveBindings, type ShortcutBindingMap } from '@/lib/shortcuts';
import { useShortcutStore } from '@/stores/useShortcutStore';

/** The keys each action currently answers to (preset + user overrides). */
export function useShortcutBindings(): ShortcutBindingMap {
  const preset = useShortcutStore((s) => s.preset);
  const overrides = useShortcutStore((s) => s.overrides);
  return useMemo(() => resolveBindings(preset, overrides), [preset, overrides]);
}

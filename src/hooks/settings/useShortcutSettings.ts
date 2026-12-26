'use client';

import { useCallback, useMemo, useState } from 'react';
import {
  bindingLabel,
  findAllConflicts,
  findConflicts,
  getShortcutPreset,
  type ConflictResolution,
  type ShortcutActionId,
  type ShortcutAssignment,
  type ShortcutConflict,
  type ShortcutPresetId,
} from '@/lib/shortcuts';
import { useShortcutBindings } from '@/hooks/useShortcutBindings';
import { useShortcutStore } from '@/stores/useShortcutStore';
import { useAlertStore } from '@/stores/useAlertStore';
import { useToastStore } from '@/stores/useToastStore';

export interface PendingAssignment {
  assignment: Omit<ShortcutAssignment, 'resolution'>;
  conflicts: ShortcutConflict[];
}

/** State and commands for the keyboard shortcut editor in Settings. */
export function useShortcutSettings() {
  const bindings = useShortcutBindings();
  const preset = useShortcutStore((s) => s.preset);
  const overrides = useShortcutStore((s) => s.overrides);
  const { setPreset, assign, removeBinding, resetAction, resetAll } = useShortcutStore.getState();
  const addToast = useToastStore((s) => s.addToast);
  const [pending, setPending] = useState<PendingAssignment | null>(null);

  const conflicts = useMemo(() => findAllConflicts(bindings), [bindings]);
  const customIds = useMemo(() => new Set(Object.keys(overrides) as ShortcutActionId[]), [overrides]);

  /** Assign keys; asks how to resolve when another action already uses them. */
  const requestAssign = useCallback(
    (assignment: Omit<ShortcutAssignment, 'resolution'>) => {
      if (bindings[assignment.actionId].includes(assignment.binding) && assignment.mode === 'add') return;
      const clashes = findConflicts(bindings, assignment.binding, assignment.actionId);
      if (clashes.length === 0) {
        assign({ ...assignment, resolution: 'clear' });
        setPending(null);
        return;
      }
      setPending({ assignment, conflicts: clashes });
    },
    [assign, bindings]
  );

  const resolvePending = useCallback(
    (resolution: ConflictResolution) => {
      if (!pending) return;
      assign({ ...pending.assignment, resolution });
      addToast({
        title: 'Shortcut updated',
        description: `${bindingLabel(pending.assignment.binding)} ${resolution === 'swap' ? 'swapped' : 'reassigned'}.`,
        type: 'success',
      });
      setPending(null);
    },
    [addToast, assign, pending]
  );

  const changePreset = useCallback(
    async (next: ShortcutPresetId) => {
      if (next === preset) return;
      if (customIds.size > 0) {
        const ok = await useAlertStore.getState().showConfirm({
          title: `Switch to ${getShortcutPreset(next).label} shortcuts?`,
          description: `Your ${customIds.size} custom binding${customIds.size === 1 ? '' : 's'} will be replaced by the preset.`,
          confirmText: 'Switch preset',
          cancelText: 'Keep current',
        });
        if (!ok) return;
      }
      setPending(null);
      setPreset(next);
      addToast({ title: 'Shortcut preset changed', description: getShortcutPreset(next).label, type: 'success' });
    },
    [addToast, customIds.size, preset, setPreset]
  );

  const resetEverything = useCallback(async () => {
    const ok = await useAlertStore.getState().showConfirm({
      title: 'Reset all shortcuts?',
      description: `Every action goes back to the ${getShortcutPreset(preset).label} keys.`,
      confirmText: 'Reset all',
      cancelText: 'Cancel',
    });
    if (!ok) return;
    setPending(null);
    resetAll();
    addToast({ title: 'Shortcuts reset', description: getShortcutPreset(preset).label, type: 'info' });
  }, [addToast, preset, resetAll]);

  return {
    bindings,
    preset,
    conflicts,
    customIds,
    pending,
    requestAssign,
    resolvePending,
    cancelPending: () => setPending(null),
    changePreset,
    resetEverything,
    removeBinding,
    resetAction,
  };
}

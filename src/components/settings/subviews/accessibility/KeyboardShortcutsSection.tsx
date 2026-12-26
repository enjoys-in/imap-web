'use client';

import React, { useCallback, useState } from 'react';
import { Compass, Keyboard, ListChecks, SquarePen } from '@/components/ui/icons';
import { SettingsCard } from '@/components/settings/ui';
import { SHORTCUT_ACTIONS, SHORTCUT_GROUPS, type ShortcutActionId, type ShortcutGroup } from '@/lib/shortcuts';
import { useShortcutSettings } from '@/hooks/settings/useShortcutSettings';
import { useShortcutCapture } from '@/hooks/settings/useShortcutCapture';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { ShortcutPresetCard } from './ShortcutPresetCard';
import { ShortcutBindingRow, type RecordMode } from './ShortcutBindingRow';
import { ShortcutConflictNotice } from './ShortcutConflictNotice';

const GROUP_ICONS: Record<ShortcutGroup, React.ComponentType<{ className?: string }>> = {
  navigation: Compass,
  triage: ListChecks,
  compose: SquarePen,
  app: Keyboard,
};

/** Preset picker and per-action key editor; edits are stored as they happen. */
export function KeyboardShortcutsSection() {
  const settings = useShortcutSettings();
  const { bindings, conflicts, customIds, pending, requestAssign } = settings;
  const shortcutsEnabled = useGeneralSettingsStore((s) => s.keyboardShortcuts !== false);
  const [target, setTarget] = useState<{ actionId: ShortcutActionId; mode: RecordMode } | null>(null);

  const onCapture = useCallback(
    (binding: string) => {
      if (target) requestAssign({ actionId: target.actionId, binding, mode: target.mode });
      setTarget(null);
    },
    [requestAssign, target]
  );
  const onCancel = useCallback(() => setTarget(null), []);
  const capture = useShortcutCapture({ onCapture, onCancel });

  const startRecording = (actionId: ShortcutActionId, mode: RecordMode) => {
    settings.cancelPending();
    setTarget({ actionId, mode });
    capture.start();
  };
  const stopRecording = () => {
    capture.cancel();
    setTarget(null);
  };

  return (
    <>
      <ShortcutPresetCard
        preset={settings.preset}
        customCount={customIds.size}
        conflictCount={conflicts.size}
        shortcutsEnabled={shortcutsEnabled}
        onPresetChange={(next) => void settings.changePreset(next)}
        onResetAll={() => void settings.resetEverything()}
      />

      {SHORTCUT_GROUPS.map((group) => (
        <SettingsCard key={group.id} title={group.label} icon={GROUP_ICONS[group.id]}>
          {SHORTCUT_ACTIONS.filter((a) => a.group === group.id).map((action) => {
            const isRecording = capture.recording && target?.actionId === action.id;
            const isPending = pending?.assignment.actionId === action.id;
            return (
              <ShortcutBindingRow
                key={action.id}
                action={action}
                bindings={bindings[action.id]}
                isCustom={customIds.has(action.id)}
                conflicts={conflicts.get(action.id)}
                recording={isRecording && target ? { mode: target.mode, firstStroke: capture.firstStroke } : null}
                onRecord={(mode) => startRecording(action.id, mode)}
                onCancelRecord={stopRecording}
                onRemove={(binding) => settings.removeBinding(action.id, binding)}
                onReset={() => settings.resetAction(action.id)}
              >
                {isPending && pending && (
                  <ShortcutConflictNotice
                    pending={pending}
                    canSwap={bindings[action.id].some((b) => b !== pending.assignment.binding)}
                    onResolve={settings.resolvePending}
                    onCancel={settings.cancelPending}
                  />
                )}
              </ShortcutBindingRow>
            );
          })}
        </SettingsCard>
      ))}
    </>
  );
}

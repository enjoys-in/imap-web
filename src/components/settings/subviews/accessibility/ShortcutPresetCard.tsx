'use client';

import React from 'react';
import { Command, Inbox, Mail, RotateCcw, TriangleAlert, Zap } from '@/components/ui/icons';
import { SETTINGS_BUTTON_CLASS, SettingsCard, SettingsChoiceGrid, type SettingsChoice } from '@/components/settings/ui';
import { SHORTCUT_PRESETS, type ShortcutPresetId } from '@/lib/shortcuts';

const PRESET_ICONS: Record<ShortcutPresetId, React.ComponentType<{ className?: string }>> = {
  airsend: Zap,
  gmail: Mail,
  outlook: Inbox,
};

const PRESET_CHOICES: readonly SettingsChoice<ShortcutPresetId>[] = SHORTCUT_PRESETS.map((p) => ({
  value: p.id,
  label: p.label,
  description: p.description,
  icon: PRESET_ICONS[p.id],
}));

interface ShortcutPresetCardProps {
  preset: ShortcutPresetId;
  customCount: number;
  conflictCount: number;
  shortcutsEnabled: boolean;
  onPresetChange: (preset: ShortcutPresetId) => void;
  onResetAll: () => void;
}

/** Preset picker plus a summary of custom bindings and clashes. */
export function ShortcutPresetCard({
  preset,
  customCount,
  conflictCount,
  shortcutsEnabled,
  onPresetChange,
  onResetAll,
}: ShortcutPresetCardProps) {
  return (
    <SettingsCard
      title="Shortcut keys"
      icon={Command}
      description="Start from a familiar layout, then change any key below. Changes apply immediately."
      actions={
        <button type="button" className={SETTINGS_BUTTON_CLASS} onClick={onResetAll} disabled={customCount === 0}>
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset all{customCount > 0 ? ` (${customCount})` : ''}</span>
        </button>
      }
    >
      <SettingsChoiceGrid options={PRESET_CHOICES} value={preset} onSelect={onPresetChange} columns={3} />
      {(!shortcutsEnabled || conflictCount > 0) && (
        <div className="space-y-1 text-[0.6875rem]">
          {!shortcutsEnabled && (
            <p className="text-neutral-500 dark:text-neutral-400">
              Shortcuts are turned off. Turn on “Single-key shortcuts” above and save to use these keys.
            </p>
          )}
          {conflictCount > 0 && (
            <p className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
              <TriangleAlert className="w-3.5 h-3.5" />
              {conflictCount} action{conflictCount === 1 ? ' shares' : 's share'} keys with another; only one of them will run.
            </p>
          )}
        </div>
      )}
    </SettingsCard>
  );
}

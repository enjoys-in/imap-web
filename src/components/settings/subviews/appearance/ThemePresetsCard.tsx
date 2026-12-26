'use client';

import React from 'react';
import { RotateCcw } from '@/components/ui/icons';
import { useGeneralSettingsStore, type SavedThemePreset } from '@/stores/useGeneralSettingsStore';
import { useUiStore } from '@/stores/useUiStore';
import { useToastStore } from '@/stores/useToastStore';
import { normalizeFontChoice, snapshotTheme, type ExportedThemeConfig } from '@/lib/themes';
import { SavedThemePresets } from './SavedThemePresets';

const MAX_PRESETS = 12;

/** Save the current look as a named preset, re-apply saved ones, or reset to defaults. */
export function ThemePresetsCard() {
  const settings = useGeneralSettingsStore();
  const mode = useUiStore((s) => s.theme);
  const setMode = useUiStore((s) => s.setTheme);
  const addToast = useToastStore((s) => s.addToast);
  const presets = settings.customThemePresets || [];

  const save = (typedName: string) => {
    const name = typedName || `${settings.designStyle} preset`;
    const preset: SavedThemePreset = {
      id: `preset-${Date.now()}`,
      name,
      createdAt: new Date().toISOString(),
      config: snapshotTheme(settings, mode, name),
    };
    settings.updateSettings({ customThemePresets: [preset, ...presets].slice(0, MAX_PRESETS) });
    addToast({ title: 'Preset saved', description: `Saved "${name}".`, type: 'success' });
  };

  const apply = (preset: SavedThemePreset) => {
    const { mode: presetMode, ...rest } = preset.config as Partial<ExportedThemeConfig>;
    delete rest.schemaVersion;
    delete rest.name;
    if (rest.fontFamily) rest.fontFamily = normalizeFontChoice(rest.fontFamily);
    if (presetMode) setMode(presetMode);
    settings.updateSettings(rest);
    addToast({ title: 'Preset applied', description: `Switched to "${preset.name}".`, type: 'info' });
  };

  const reset = () => {
    settings.resetAppearance();
    setMode('dark');
    addToast({ title: 'Appearance reset', description: 'Restored the default AirSend look.', type: 'info' });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 text-xs">Saved looks &amp; reset</h3>
          <p className="text-[0.6875rem] text-neutral-500 dark:text-neutral-400 mt-0.5">
            Save the current combination to switch back to it later, or restore AirSend defaults.
          </p>
        </div>
        <button
          type="button"
          onClick={reset}
          className="h-8 px-3 rounded-md border border-red-300 dark:border-red-900/70 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </div>
      <SavedThemePresets
        presets={presets}
        onSave={save}
        onApply={apply}
        onDelete={(id) => settings.updateSettings({ customThemePresets: presets.filter((p) => p.id !== id) })}
      />
    </div>
  );
}

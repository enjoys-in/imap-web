'use client';

import React, { useRef, useState } from 'react';
import { Download, Upload, RotateCcw, BookmarkPlus, Trash2 } from 'lucide-react';
import { useGeneralSettingsStore, SavedThemePreset } from '@/stores/useGeneralSettingsStore';
import { useUiStore } from '@/stores/useUiStore';
import { useToastStore } from '@/stores/useToastStore';
import {
  ExportedThemeConfig,
  downloadThemeJson,
  validateImportedTheme,
} from '@/lib/themes';

export function ThemeImportExportCard() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [presetName, setPresetName] = useState('');
  const settings = useGeneralSettingsStore();
  const mode = useUiStore((s) => s.theme);
  const setMode = useUiStore((s) => s.setTheme);
  const addToast = useToastStore((s) => s.addToast);

  const buildCurrentConfig = (name?: string): ExportedThemeConfig => ({
    schemaVersion: 1,
    name,
    mode,
    colorTheme: settings.colorTheme,
    designStyle: settings.designStyle,
    surfaceEffect: settings.surfaceEffect,
    accentColor: settings.accentColor,
    headerTheme: settings.headerTheme,
    density: settings.density,
    fontSize: settings.fontSize,
    fontFamily: settings.fontFamily,
    sidebarMode: settings.sidebarMode,
    folderBadgeStyle: settings.folderBadgeStyle,
    previewLines: settings.previewLines,
    showAvatars: settings.showAvatars,
    senderProminence: settings.senderProminence,
    dateDisplayFormat: settings.dateDisplayFormat,
    unreadIndicatorStyle: settings.unreadIndicatorStyle,
    smartDarkInvert: settings.smartDarkInvert,
    scheduleLightStart: settings.scheduleLightStart,
    scheduleDarkStart: settings.scheduleDarkStart,
  });

  const handleExport = () => {
    const cfg = buildCurrentConfig(`${settings.designStyle}-${settings.colorTheme}`);
    downloadThemeJson(cfg, `airsend-theme-${settings.designStyle}.json`);
    addToast({ title: 'Theme exported', description: 'Saved JSON configuration file.', type: 'success' });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const valid = validateImportedTheme(parsed);
      if (!valid) {
        addToast({ title: 'Invalid theme file', description: 'No valid theme properties found.', type: 'error' });
        return;
      }
      const { mode: importedMode, ...rest } = valid;
      if (importedMode) setMode(importedMode);
      settings.updateSettings(rest);
      addToast({ title: 'Theme imported', description: `Applied settings from ${file.name}.`, type: 'success' });
    } catch {
      addToast({ title: 'Import failed', description: 'Could not parse JSON theme file.', type: 'error' });
    }
  };

  const handleSavePreset = () => {
    const name = presetName.trim() || `${settings.designStyle} preset`;
    const newPreset: SavedThemePreset = {
      id: `preset-${Date.now()}`,
      name,
      createdAt: new Date().toISOString(),
      config: buildCurrentConfig(name),
    };
    settings.updateSettings({
      customThemePresets: [newPreset, ...(settings.customThemePresets || [])].slice(0, 12),
    });
    setPresetName('');
    addToast({ title: 'Preset saved', description: `Saved "${name}".`, type: 'success' });
  };

  const handleApplyPreset = (preset: SavedThemePreset) => {
    const rest = { ...preset.config } as Partial<ExportedThemeConfig>;
    const pMode = rest.mode;
    delete rest.mode;
    delete rest.schemaVersion;
    delete rest.name;
    if (pMode) setMode(pMode);
    settings.updateSettings(rest);
    addToast({ title: 'Preset applied', description: `Switched to "${preset.name}".`, type: 'info' });
  };

  const handleDeletePreset = (id: string) => {
    settings.updateSettings({
      customThemePresets: (settings.customThemePresets || []).filter((p) => p.id !== id),
    });
  };

  const handleReset = () => {
    settings.resetAppearance();
    setMode('dark');
    addToast({ title: 'Appearance reset', description: 'Restored default AirSend look and theme.', type: 'info' });
  };

  const savedPresets = settings.customThemePresets || [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 text-xs">
            Presets, Import / Export & Reset
          </h3>
          <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
            Save your current combination, share it as JSON, or restore AirSend defaults.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="h-8 px-3 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#222222] hover:border-[#0078d4] text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-8 px-3 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#222222] hover:border-[#0078d4] text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import JSON</span>
          </button>
          <input ref={fileInputRef} type="file" accept=".json,application/json" onChange={handleImportFile} className="hidden" />

          <button
            type="button"
            onClick={handleReset}
            className="h-8 px-3 rounded-md border border-red-300 dark:border-red-900/70 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Save Current Combo */}
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={presetName}
          onChange={(e) => setPresetName(e.target.value)}
          placeholder="Name current style & theme combination..."
          className="h-8 px-3 flex-1 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#222222] text-xs focus:outline-none focus:border-[#0078d4]"
        />
        <button
          type="button"
          onClick={handleSavePreset}
          className="h-8 px-3 rounded-md bg-[#0078d4] hover:bg-[#106ebe] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
        >
          <BookmarkPlus className="w-3.5 h-3.5" />
          <span>Save Preset</span>
        </button>
      </div>

      {savedPresets.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {savedPresets.map((p) => (
            <div
              key={p.id}
              className="flex items-center gap-1.5 pl-2.5 pr-1 py-1 rounded-full border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#222222] text-[11px]"
            >
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: p.config.accentColor }} />
              <button
                type="button"
                onClick={() => handleApplyPreset(p)}
                className="font-medium text-neutral-800 dark:text-neutral-200 hover:text-[#0078d4] cursor-pointer"
              >
                {p.name}
              </button>
              <button
                type="button"
                onClick={() => handleDeletePreset(p.id)}
                title="Remove preset"
                className="p-0.5 text-neutral-400 hover:text-red-500 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

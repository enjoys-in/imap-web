'use client';

import React, { useState } from 'react';
import { BookmarkPlus, Trash2 } from '@/components/ui/icons';
import type { SavedThemePreset } from '@/stores/useGeneralSettingsStore';

interface SavedThemePresetsProps {
  presets: SavedThemePreset[];
  onSave: (name: string) => void;
  onApply: (preset: SavedThemePreset) => void;
  onDelete: (id: string) => void;
}

/** Name-and-save the current look, plus chips to re-apply or remove saved ones. */
export function SavedThemePresets({ presets, onSave, onApply, onDelete }: SavedThemePresetsProps) {
  const [presetName, setPresetName] = useState('');

  const handleSave = () => {
    onSave(presetName.trim());
    setPresetName('');
  };

  return (
    <>
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={presetName}
          onChange={(e) => setPresetName(e.target.value)}
          placeholder="Name current style & theme combination..."
          className="h-8 px-3 flex-1 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-elevated text-xs focus:outline-none focus:border-accent"
        />
        <button
          type="button"
          onClick={handleSave}
          className="h-8 px-3 rounded-md bg-accent hover:bg-accent-hover text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
        >
          <BookmarkPlus className="w-3.5 h-3.5" />
          <span>Save Preset</span>
        </button>
      </div>

      {presets.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {presets.map((p) => (
            <div
              key={p.id}
              className="flex items-center gap-1.5 pl-2.5 pr-1 py-1 rounded-full border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-elevated text-[0.6875rem]"
            >
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: p.config.accentColor }} />
              <button
                type="button"
                onClick={() => onApply(p)}
                className="font-medium text-neutral-800 dark:text-neutral-200 hover:text-accent-fg cursor-pointer"
              >
                {p.name}
              </button>
              <button
                type="button"
                onClick={() => onDelete(p.id)}
                title="Remove preset"
                className="p-0.5 text-neutral-400 hover:text-red-500 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

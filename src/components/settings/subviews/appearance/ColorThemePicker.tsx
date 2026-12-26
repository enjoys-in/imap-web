'use client';

import React, { useState } from 'react';
import { Check, Palette } from '@/components/ui/icons';
import { THEME_PRESETS, ThemeCategory, ThemePreset } from '@/lib/themes';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { useUiStore } from '@/stores/useUiStore';
import { cn } from '@/lib/utils';

type FilterTab = 'all' | ThemeCategory;

const TABS: readonly { id: FilterTab; label: string }[] = [
  { id: 'all', label: 'All (28)' },
  { id: 'standard', label: 'Standard & Comfort' },
  { id: 'brand', label: 'Brand Palettes' },
  { id: 'editor', label: 'Editor Classics' },
];

export function ColorThemePicker() {
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const colorTheme = useGeneralSettingsStore((s) => s.colorTheme || 'default-dark');
  const updateSettings = useGeneralSettingsStore((s) => s.updateSettings);
  const mode = useUiStore((s) => s.theme);
  const setMode = useUiStore((s) => s.setTheme);

  const visibleThemes =
    activeTab === 'all'
      ? THEME_PRESETS
      : THEME_PRESETS.filter((t) => t.category === activeTab);

  const handleSelect = (preset: ThemePreset) => {
    updateSettings({
      colorTheme: preset.id,
      accentColor: preset.accentDefault,
    });
    if (mode !== 'scheduled') {
      setMode(preset.isDark ? 'dark' : 'light');
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 text-xs flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5 text-accent-fg" />
            <span>Color Theme Presets</span>
          </h3>
          <p className="text-[0.6875rem] text-neutral-500 dark:text-neutral-400 mt-0.5">
            Choose OLED, Midnight, Sepia, High Contrast, brand palettes, or classic editor themes.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 bg-neutral-200/70 dark:bg-neutral-800/80 p-0.5 rounded-lg shrink-0">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'px-2 py-1 text-[0.625rem] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap',
                activeTab === tab.id
                  ? 'bg-white dark:bg-elevated text-neutral-900 dark:text-white shadow-2xs'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 max-h-[360px] overflow-y-auto pr-1">
        {visibleThemes.map((preset) => {
          const isSelected = colorTheme === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleSelect(preset)}
              className={cn(
                'group p-2 rounded-lg border text-left transition-all cursor-pointer flex flex-col gap-2',
                isSelected
                  ? 'border-accent bg-accent/10 ring-1 ring-accent'
                  : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-surface hover:border-neutral-400 dark:hover:border-neutral-600'
              )}
            >
              {/* 4-Swatch Thumbnail */}
              <div
                className="w-full h-10 rounded-md overflow-hidden border border-black/10 dark:border-white/10 flex relative"
                style={{ backgroundColor: preset.bgBase }}
              >
                <div className="w-1/4 h-full" style={{ backgroundColor: preset.bgSurface }} />
                <div className="flex-1 p-1.5 flex flex-col justify-between">
                  <div className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: preset.accentDefault }} />
                    <span className="h-1 flex-1 rounded-full" style={{ backgroundColor: preset.textPrimary, opacity: 0.7 }} />
                  </div>
                  <div className="h-1.5 w-3/4 rounded-full" style={{ backgroundColor: preset.bgElevated }} />
                </div>
                {isSelected && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-accent text-white flex items-center justify-center shadow-xs">
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </span>
                )}
              </div>

              <div className="min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[0.6875rem] font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                    {preset.label}
                  </span>
                  <span className="text-[0.5625rem] uppercase font-medium text-neutral-400 shrink-0">
                    {preset.isDark ? 'Dark' : 'Light'}
                  </span>
                </div>
                <span className="text-[0.625rem] text-neutral-500 dark:text-neutral-400 truncate block">
                  {preset.description}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

'use client';

import React from 'react';
import { Check, RotateCcw, Sparkles } from '@/components/ui/icons';
import {
  DESIGN_STYLE_PRESETS,
  DesignStyle,
  DesignStylePreset,
  normalizeFontChoice,
} from '@/lib/themes';
import { StyleMiniPreview } from './StyleMiniPreview';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { useResolvedTheme } from '@/hooks/useResolvedTheme';
import { cn } from '@/lib/utils';

export function DesignStyleSelector() {
  const designStyle = useGeneralSettingsStore((s) => s.designStyle || 'default');
  const matchStylePalette = useGeneralSettingsStore((s) => s.matchStylePalette ?? true);
  const updateSettings = useGeneralSettingsStore((s) => s.updateSettings);
  const overrideCount = useGeneralSettingsStore(
    (s) =>
      [
        normalizeFontChoice(s.fontFamily) !== 'auto',
        s.cornerStyle && s.cornerStyle !== 'auto',
        s.selectionStyle && s.selectionStyle !== 'auto',
        s.listLayout && s.listLayout !== 'auto',
      ].filter(Boolean).length
  );
  const { isDark } = useResolvedTheme();

  const resetOverrides = () =>
    updateSettings({ fontFamily: 'auto', cornerStyle: 'auto', selectionStyle: 'auto', listLayout: 'auto' });

  const handleSelectStyle = (style: DesignStylePreset) => {
    if (!matchStylePalette) {
      updateSettings({ designStyle: style.id });
      return;
    }
    updateSettings({
      designStyle: style.id,
      colorTheme: isDark ? style.recommendedDarkTheme : style.recommendedLightTheme,
      accentColor: style.accentHex,
      headerTheme: style.recommendedHeaderTheme,
      surfaceEffect: style.recommendedSurface,
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 text-xs flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-accent-fg" />
            <span>Look / Style</span>
          </h3>
          <p className="text-[0.6875rem] text-neutral-500 dark:text-neutral-400 mt-0.5">
            Switch the entire interface design language — geometry, navigation chrome, search bar, and card styling.
          </p>
        </div>

        <label className="flex items-center gap-2 text-[0.6875rem] text-neutral-600 dark:text-neutral-300 cursor-pointer select-none shrink-0">
          <input
            type="checkbox"
            checked={matchStylePalette}
            onChange={(e) => updateSettings({ matchStylePalette: e.target.checked })}
            className="w-3.5 h-3.5 accent-accent rounded cursor-pointer"
          />
          <span>Match colors & finish</span>
        </label>
      </div>

      {overrideCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-md bg-accent/10 text-[0.6875rem] text-neutral-700 dark:text-neutral-300">
          <span>
            {overrideCount} {overrideCount === 1 ? 'customization overrides' : 'customizations override'} this style (typeface,
            corners, selection or list rows).
          </span>
          <button
            type="button"
            onClick={resetOverrides}
            className="flex items-center gap-1 font-semibold text-accent-fg hover:underline cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Reset to style defaults
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {DESIGN_STYLE_PRESETS.map((style) => {
          const isSelected = designStyle === (style.id as DesignStyle);
          return (
            <button
              key={style.id}
              type="button"
              onClick={() => handleSelectStyle(style)}
              className={cn(
                'group relative p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-2.5',
                isSelected
                  ? 'border-accent bg-accent/10 ring-1 ring-accent shadow-xs'
                  : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-surface hover:border-neutral-400 dark:hover:border-neutral-600'
              )}
            >
              <StyleMiniPreview style={style} />

              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-xs text-neutral-900 dark:text-neutral-100">
                      {style.label}
                    </span>
                    <span className="text-[0.625rem] font-medium px-1.5 py-0.5 rounded-full bg-neutral-200/80 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300">
                      {style.badge}
                    </span>
                  </div>
                  <span className="text-[0.6875rem] text-neutral-500 dark:text-neutral-400 block truncate">
                    {style.subtitle}
                  </span>
                </div>

                {isSelected && (
                  <span className="w-5 h-5 rounded-full bg-accent text-white flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-1">
                {style.highlights.map((item) => (
                  <span
                    key={item}
                    className="text-[0.625rem] px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800/80 text-neutral-500 dark:text-neutral-400"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

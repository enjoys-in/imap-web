'use client';

import React from 'react';
import { Check, RotateCcw, Sparkles } from 'lucide-react';
import {
  DESIGN_STYLE_PRESETS,
  DesignStyle,
  DesignStylePreset,
  normalizeFontChoice,
} from '@/lib/themes';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { useResolvedTheme } from '@/hooks/useResolvedTheme';
import { cn } from '@/lib/utils';

function StyleMiniPreview({ style }: { style: DesignStylePreset }) {
  const { preview } = style;
  return (
    <div
      className="w-full h-20 overflow-hidden border border-black/10 dark:border-white/10 flex flex-col shadow-inner"
      style={{ backgroundColor: preview.canvasBg, borderRadius: preview.cardRadius }}
    >
      {/* Mini Header */}
      <div
        className="h-4 px-1.5 flex items-center justify-between gap-1 shrink-0"
        style={{ background: preview.headerBg }}
      >
        <div className="flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-white/70" />
          <span
            className="w-6 h-1.5 rounded-full"
            style={{
              backgroundColor: preview.headerDarkText ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.45)',
            }}
          />
        </div>
        <div
          className="flex-1 max-w-[44%] h-2"
          style={{
            borderRadius: preview.searchRadius,
            backgroundColor: preview.headerDarkText ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.22)',
          }}
        />
        <span
          className="w-2 h-2 rounded-full"
          style={{ backgroundColor: preview.accent }}
        />
      </div>

      {/* Mini Body */}
      <div className="flex-1 flex min-h-0">
        {/* Mini Sidebar */}
        <div
          className="w-11 p-1 flex flex-col gap-1 shrink-0 border-r border-black/10 dark:border-white/10"
          style={{ backgroundColor: preview.railBg }}
        >
          <div
            className="h-2.5 w-full flex items-center justify-center"
            style={{ backgroundColor: preview.accent, borderRadius: preview.buttonRadius }}
          >
            <span className="w-4 h-0.5 rounded-full bg-white/90" />
          </div>
          <div
            className="h-2 w-full relative flex items-center px-1"
            style={{
              backgroundColor: preview.activeStyle === 'soft' ? preview.panelBg : 'rgba(128,128,128,0.22)',
              borderRadius: preview.buttonRadius,
            }}
          >
            {(preview.activeStyle === 'pill' || preview.activeStyle === 'stripe' || preview.activeStyle === 'bar') && (
              <span
                className="w-0.5 h-1.5 rounded-full mr-0.5 shrink-0"
                style={{ backgroundColor: preview.accent }}
              />
            )}
            <span className="flex-1 h-0.5 rounded-full bg-neutral-400/70" />
          </div>
          <span className="h-1.5 w-3/4 mx-0.5 rounded-full bg-neutral-500/30" />
          <span className="h-1.5 w-2/3 mx-0.5 rounded-full bg-neutral-500/25" />
        </div>

        {/* Mini Mail Rows */}
        <div className="flex-1 p-1.5 flex flex-col gap-1 min-w-0">
          <div
            className="h-4.5 px-1.5 flex items-center gap-1 relative overflow-hidden"
            style={{
              backgroundColor:
                style.id === 'apple' ? preview.accent : preview.panelBg,
              borderRadius: preview.cardRadius,
              borderLeft:
                preview.activeStyle === 'stripe'
                  ? `2.5px solid ${preview.accent}`
                  : undefined,
            }}
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{
                backgroundColor: style.id === 'apple' ? 'rgba(255,255,255,0.85)' : preview.accent,
              }}
            />
            <div className="flex-1 space-y-0.5 min-w-0">
              <span
                className="block h-1 w-3/4 rounded-full"
                style={{
                  backgroundColor: style.id === 'apple' ? 'rgba(255,255,255,0.9)' : 'rgba(130,130,140,0.65)',
                }}
              />
              <span
                className="block h-1 w-1/2 rounded-full"
                style={{
                  backgroundColor: style.id === 'apple' ? 'rgba(255,255,255,0.6)' : 'rgba(130,130,140,0.35)',
                }}
              />
            </div>
          </div>

          <div
            className="h-3.5 px-1.5 flex items-center gap-1 border border-black/5 dark:border-white/5"
            style={{ borderRadius: preview.cardRadius }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-neutral-400/40 shrink-0" />
            <span className="flex-1 h-1 rounded-full bg-neutral-400/35" />
          </div>
        </div>
      </div>
    </div>
  );
}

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
            <Sparkles className="w-3.5 h-3.5 text-[#0078d4]" />
            <span>Look / Style</span>
          </h3>
          <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
            Switch the entire interface design language — geometry, navigation chrome, search bar, and card styling.
          </p>
        </div>

        <label className="flex items-center gap-2 text-[11px] text-neutral-600 dark:text-neutral-300 cursor-pointer select-none shrink-0">
          <input
            type="checkbox"
            checked={matchStylePalette}
            onChange={(e) => updateSettings({ matchStylePalette: e.target.checked })}
            className="w-3.5 h-3.5 accent-[#0078d4] rounded cursor-pointer"
          />
          <span>Match colors & finish</span>
        </label>
      </div>

      {overrideCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-md bg-[#0078d4]/10 text-[11px] text-neutral-700 dark:text-neutral-300">
          <span>
            {overrideCount} {overrideCount === 1 ? 'customization overrides' : 'customizations override'} this style (typeface,
            corners, selection or list rows).
          </span>
          <button
            type="button"
            onClick={resetOverrides}
            className="flex items-center gap-1 font-semibold text-[#0078d4] hover:underline cursor-pointer"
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
                  ? 'border-[#0078d4] bg-[#0078d4]/10 ring-1 ring-[#0078d4] shadow-xs'
                  : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1a1a1a] hover:border-neutral-400 dark:hover:border-neutral-600'
              )}
            >
              <StyleMiniPreview style={style} />

              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-xs text-neutral-900 dark:text-neutral-100">
                      {style.label}
                    </span>
                    <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-neutral-200/80 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300">
                      {style.badge}
                    </span>
                  </div>
                  <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block truncate">
                    {style.subtitle}
                  </span>
                </div>

                {isSelected && (
                  <span className="w-5 h-5 rounded-full bg-[#0078d4] text-white flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-1">
                {style.highlights.map((item) => (
                  <span
                    key={item}
                    className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800/80 text-neutral-500 dark:text-neutral-400"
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

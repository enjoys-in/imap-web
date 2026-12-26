'use client';

import React, { useState } from 'react';
import { Type } from '@/components/ui/icons';
import { useGeneralSettingsStore, FontSize } from '@/stores/useGeneralSettingsStore';
import {
  FONT_OPTIONS,
  FONT_STACKS,
  STYLE_FONT,
  LineHeightChoice,
  getDesignStylePreset,
  normalizeFontChoice,
  resolveEffectiveFont,
  sanitizeFontFamily,
} from '@/lib/themes';
import { cn } from '@/lib/utils';

const FONT_SIZE_OPTIONS: readonly { value: FontSize; label: string; desc: string }[] = [
  { value: 'small', label: 'Small', desc: '90%' },
  { value: 'medium', label: 'Default', desc: '100%' },
  { value: 'large', label: 'Large', desc: '110%' },
];

const LINE_HEIGHT_OPTIONS: readonly { value: LineHeightChoice; label: string; desc: string }[] = [
  { value: 'tight', label: 'Tight', desc: 'More on screen' },
  { value: 'normal', label: 'Normal', desc: 'Balanced' },
  { value: 'relaxed', label: 'Relaxed', desc: 'Easier reading' },
];

const OPTION_CLASS = 'p-2 rounded-md border text-center transition-all cursor-pointer';
const SELECTED_CLASS =
  'border-accent bg-accent/10 dark:bg-accent/15 font-semibold text-accent-fg dark:text-accent-fg';
const IDLE_CLASS =
  'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-surface text-neutral-700 dark:text-neutral-300 hover:border-neutral-400';

export function TypographySelector() {
  const fontSize = useGeneralSettingsStore((s) => s.fontSize || 'medium');
  const fontFamily = useGeneralSettingsStore((s) => normalizeFontChoice(s.fontFamily));
  const customFontFamily = useGeneralSettingsStore((s) => s.customFontFamily || '');
  const lineHeight = useGeneralSettingsStore((s) => s.lineHeight || 'normal');
  const designStyle = useGeneralSettingsStore((s) => s.designStyle || 'default');
  const updateSettings = useGeneralSettingsStore((s) => s.updateSettings);
  const [customDraft, setCustomDraft] = useState(customFontFamily);

  const styleLabel = getDesignStylePreset(designStyle).label;
  const styleFontLabel = FONT_OPTIONS.find((o) => o.value === STYLE_FONT[designStyle])?.label ?? 'Geist';
  const effectiveFont = resolveEffectiveFont(fontFamily, customFontFamily, designStyle);

  const commitCustom = () => {
    const clean = sanitizeFontFamily(customDraft);
    setCustomDraft(clean);
    updateSettings({ customFontFamily: clean, fontFamily: clean ? 'custom' : 'auto' });
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 text-xs flex items-center gap-1.5">
          <Type className="w-3.5 h-3.5 text-accent-fg" />
          <span>Typography</span>
        </h3>
        <p className="text-[0.6875rem] text-neutral-500 dark:text-neutral-400 mt-0.5">
          Typeface, text scale and line spacing for the whole app. &ldquo;Match Look/Style&rdquo; uses {styleFontLabel} for {styleLabel}.
        </p>
      </div>

      <div className="space-y-2">
        <span className="text-xs font-medium text-neutral-800 dark:text-neutral-200 block">Typeface</span>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {FONT_OPTIONS.map((opt) => {
            const isSelected = fontFamily === opt.value;
            const sampleFont =
              opt.value === 'auto'
                ? FONT_STACKS[STYLE_FONT[designStyle]]
                : opt.value === 'custom'
                ? resolveEffectiveFont('custom', customFontFamily, designStyle)
                : FONT_STACKS[opt.value];
            return (
              <button
                type="button"
                key={opt.value}
                onClick={() =>
                  opt.value === 'custom' && !customFontFamily
                    ? document.getElementById('appearance-custom-font')?.focus()
                    : updateSettings({ fontFamily: opt.value })
                }
                className={cn(OPTION_CLASS, 'text-left', isSelected ? SELECTED_CLASS : IDLE_CLASS)}
              >
                <span className="block text-lg leading-tight" style={{ fontFamily: sampleFont }}>
                  Aa
                </span>
                <span className="text-xs block truncate mt-0.5">{opt.label}</span>
                <span className="text-[0.625rem] text-neutral-500 block truncate font-normal">{opt.hint}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
          <input
            id="appearance-custom-font"
            type="text"
            value={customDraft}
            onChange={(e) => setCustomDraft(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && commitCustom()}
            placeholder='Custom font, e.g. "IBM Plex Sans", Nunito'
            className="h-8 px-3 flex-1 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-elevated text-xs focus:outline-none focus:border-accent"
          />
          <button
            type="button"
            onClick={commitCustom}
            className="h-8 px-3 rounded-md bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer shrink-0"
          >
            Use custom font
          </button>
        </div>
        <p className="text-[0.625rem] text-neutral-500 dark:text-neutral-400">
          Custom fonts must be installed on this device; unavailable faces fall back to your system font.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <span className="text-xs font-medium text-neutral-800 dark:text-neutral-200 block">Text scale</span>
          <div className="grid grid-cols-3 gap-2">
            {FONT_SIZE_OPTIONS.map((opt) => (
              <button
                type="button"
                key={opt.value}
                onClick={() => updateSettings({ fontSize: opt.value })}
                className={cn(OPTION_CLASS, fontSize === opt.value ? SELECTED_CLASS : IDLE_CLASS)}
              >
                <span className="text-xs block">{opt.label}</span>
                <span className="text-[0.625rem] text-neutral-500 block mt-0.5">{opt.desc}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-medium text-neutral-800 dark:text-neutral-200 block">Line spacing</span>
          <div className="grid grid-cols-3 gap-2">
            {LINE_HEIGHT_OPTIONS.map((opt) => (
              <button
                type="button"
                key={opt.value}
                onClick={() => updateSettings({ lineHeight: opt.value })}
                className={cn(OPTION_CLASS, lineHeight === opt.value ? SELECTED_CLASS : IDLE_CLASS)}
              >
                <span className="text-xs block">{opt.label}</span>
                <span className="text-[0.625rem] text-neutral-500 block mt-0.5">{opt.desc}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div
        className="p-3 rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-surface"
        style={{ fontFamily: effectiveFont }}
      >
        <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">Quarterly planning — agenda attached</p>
        <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">
          Hi team, the draft roadmap and budget notes are ready for review before Thursday&rsquo;s sync. 0123456789
        </p>
      </div>
    </div>
  );
}

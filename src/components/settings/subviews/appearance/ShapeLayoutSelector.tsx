'use client';

import React from 'react';
import { Shapes } from '@/components/ui/icons';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import {
  CORNER_PRESETS,
  CornerStyle,
  ListLayout,
  SelectionStyle,
  getDesignStylePreset,
} from '@/lib/themes';
import { cn } from '@/lib/utils';

const CORNER_OPTIONS: readonly { value: CornerStyle; label: string }[] = [
  { value: 'auto', label: 'Match style' },
  { value: 'sharp', label: 'Sharp' },
  { value: 'standard', label: 'Standard' },
  { value: 'rounded', label: 'Rounded' },
  { value: 'pill', label: 'Pill' },
];

const SELECTION_OPTIONS: readonly { value: SelectionStyle; label: string }[] = [
  { value: 'auto', label: 'Match style' },
  { value: 'filled', label: 'Filled' },
  { value: 'soft', label: 'Soft tint' },
  { value: 'stripe', label: 'Side stripe' },
  { value: 'outline', label: 'Outline' },
];

const LIST_LAYOUT_OPTIONS: readonly { value: ListLayout; label: string; desc: string }[] = [
  { value: 'auto', label: 'Match style', desc: 'Whatever the Look uses' },
  { value: 'flat', label: 'Flat list', desc: 'Dividers · Outlook, Gmail' },
  { value: 'cards', label: 'Cards', desc: 'Floating rows · macOS, Proton' },
];

const SELECTED = 'border-[#0078d4] bg-[#0078d4]/10 ring-1 ring-[#0078d4]';
const IDLE = 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1a1a1a] hover:border-neutral-400 dark:hover:border-neutral-600';

function cornerRadius(value: CornerStyle, styleRadius: string): string {
  return value === 'auto' ? styleRadius : CORNER_PRESETS[value]['--r-btn'];
}

function SelectionSwatch({ value }: { value: SelectionStyle }) {
  const base = 'h-3 w-full rounded-sm flex items-center px-1';
  const line = <span className="h-0.5 w-2/3 rounded-full bg-current opacity-70" />;
  if (value === 'filled') return <span className={cn(base, 'bg-[#0078d4] text-white')}>{line}</span>;
  if (value === 'soft') return <span className={cn(base, 'bg-[#0078d4]/25 text-neutral-600 dark:text-neutral-300')}>{line}</span>;
  if (value === 'stripe')
    return <span className={cn(base, 'bg-[#0078d4]/15 text-neutral-600 dark:text-neutral-300 shadow-[inset_3px_0_0_var(--accent)]')}>{line}</span>;
  if (value === 'outline')
    return <span className={cn(base, 'text-neutral-600 dark:text-neutral-300 shadow-[inset_0_0_0_1.5px_var(--accent)]')}>{line}</span>;
  return <span className={cn(base, 'bg-neutral-300/60 dark:bg-neutral-700/60 text-neutral-500')}>{line}</span>;
}

export function ShapeLayoutSelector() {
  const cornerStyle = useGeneralSettingsStore((s) => s.cornerStyle || 'auto');
  const selectionStyle = useGeneralSettingsStore((s) => s.selectionStyle || 'auto');
  const listLayout = useGeneralSettingsStore((s) => s.listLayout || 'auto');
  const designStyle = useGeneralSettingsStore((s) => s.designStyle || 'default');
  const updateSettings = useGeneralSettingsStore((s) => s.updateSettings);
  const style = getDesignStylePreset(designStyle);

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 text-xs flex items-center gap-1.5">
          <Shapes className="w-3.5 h-3.5 text-[#0078d4]" />
          <span>Shape &amp; Layout</span>
        </h3>
        <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
          Override the {style.label} look&rsquo;s geometry. &ldquo;Match style&rdquo; keeps what the Look/Style defines.
        </p>
      </div>

      <div className="space-y-2">
        <span className="text-xs font-medium text-neutral-800 dark:text-neutral-200 block">Corners</span>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
          {CORNER_OPTIONS.map((opt) => (
            <button
              type="button"
              key={opt.value}
              onClick={() => updateSettings({ cornerStyle: opt.value })}
              className={cn('p-2 rounded-md border cursor-pointer transition-all flex flex-col items-center gap-1.5', cornerStyle === opt.value ? SELECTED : IDLE)}
            >
              <span
                className="h-6 w-14 border-2 border-[#0078d4] bg-[#0078d4]/10"
                style={{ borderRadius: cornerRadius(opt.value, style.preview.buttonRadius) }}
              />
              <span className="text-[11px] font-medium text-neutral-700 dark:text-neutral-300">{opt.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <span className="text-xs font-medium text-neutral-800 dark:text-neutral-200 block">Selected message &amp; folder</span>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
          {SELECTION_OPTIONS.map((opt) => (
            <button
              type="button"
              key={opt.value}
              onClick={() => updateSettings({ selectionStyle: opt.value })}
              className={cn('p-2 rounded-md border cursor-pointer transition-all flex flex-col gap-1.5', selectionStyle === opt.value ? SELECTED : IDLE)}
            >
              <SelectionSwatch value={opt.value} />
              <span className="text-[11px] font-medium text-neutral-700 dark:text-neutral-300 text-center">{opt.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <span className="text-xs font-medium text-neutral-800 dark:text-neutral-200 block">Message list rows</span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {LIST_LAYOUT_OPTIONS.map((opt) => (
            <button
              type="button"
              key={opt.value}
              onClick={() => updateSettings({ listLayout: opt.value })}
              className={cn('p-2 rounded-md border cursor-pointer transition-all text-left flex items-center gap-2.5', listLayout === opt.value ? SELECTED : IDLE)}
            >
              <span className="w-10 shrink-0 flex flex-col gap-0.5">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className={cn(
                      'h-1.5 bg-neutral-300 dark:bg-neutral-600',
                      opt.value === 'cards' ? 'rounded-sm mx-0.5' : opt.value === 'flat' ? 'border-b border-neutral-400/60' : 'rounded-[1px]'
                    )}
                  />
                ))}
              </span>
              <span className="min-w-0">
                <span className="text-xs font-medium text-neutral-800 dark:text-neutral-200 block">{opt.label}</span>
                <span className="text-[10px] text-neutral-500 block truncate">{opt.desc}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

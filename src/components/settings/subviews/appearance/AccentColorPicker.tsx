'use client';

import React, { useState } from 'react';
import { Check, Pipette } from '@/components/ui/icons';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { isValidHexColor } from '@/lib/themes';
import { cn } from '@/lib/utils';

export interface AccentOption {
  id: string;
  label: string;
  hex: string;
}

export const ACCENT_PALETTE: readonly AccentOption[] = [
  { id: 'vivid', label: 'Vivid Blue', hex: '#0969da' },
  { id: 'blue', label: 'AirSend Blue', hex: '#0078d4' },
  { id: 'apple', label: 'Apple Blue', hex: '#007aff' },
  { id: 'google', label: 'Google Blue', hex: '#0b57d0' },
  { id: 'proton', label: 'Proton Violet', hex: '#6d4aff' },
  { id: 'purple', label: 'Royal Purple', hex: '#5c2d91' },
  { id: 'teal', label: 'Teal', hex: '#008272' },
  { id: 'crimson', label: 'Crimson', hex: '#c30052' },
  { id: 'amber', label: 'Amber', hex: '#d83b01' },
  { id: 'graphite', label: 'Graphite', hex: '#484644' },
];

export function AccentColorPicker() {
  const accentColor = useGeneralSettingsStore((s) => s.accentColor || '#0078d4');
  const updateSettings = useGeneralSettingsStore((s) => s.updateSettings);
  const [draftHex, setDraftHex] = useState<string | null>(null);
  const hexInput = draftHex ?? accentColor;

  const handleSelect = (hex: string) => {
    setDraftHex(null);
    updateSettings({ accentColor: hex });
  };

  const handleHexChange = (val: string) => {
    const normalized = val.startsWith('#') ? val : `#${val}`;
    setDraftHex(normalized);
    if (isValidHexColor(normalized)) {
      updateSettings({ accentColor: normalized.toLowerCase() });
      setDraftHex(null);
    }
  };

  return (
    <div className="space-y-3">
      <div>
        <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 text-xs">
          Accent Color
        </h3>
        <p className="text-[0.6875rem] text-neutral-500 dark:text-neutral-400 mt-0.5">
          Applies globally to buttons, active selections, links, badges, and focus rings — or pick any custom hex color.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        {ACCENT_PALETTE.map((color) => {
          const isSelected = accentColor.toLowerCase() === color.hex.toLowerCase();
          return (
            <button
              type="button"
              key={color.id}
              onClick={() => handleSelect(color.hex)}
              className={cn(
                'group flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs transition-all cursor-pointer',
                isSelected
                  ? 'border-neutral-900 dark:border-white ring-2 ring-offset-2 ring-neutral-400 dark:ring-offset-[#1a1a1a]'
                  : 'border-neutral-200 dark:border-neutral-700 hover:border-neutral-400'
              )}
              title={color.label}
              aria-label={color.label}
            >
              <span
                className="w-3.5 h-3.5 rounded-full flex items-center justify-center shrink-0 shadow-xs"
                style={{ backgroundColor: color.hex }}
              >
                {isSelected && <Check className="w-2.5 h-2.5 text-white stroke-[3]" />}
              </span>
              <span className="text-neutral-700 dark:text-neutral-300 font-medium text-[0.6875rem]">
                {color.label}
              </span>
            </button>
          );
        })}

        {/* Custom Hex Picker */}
        <div className="flex items-center gap-1.5 pl-2 pr-1.5 py-1 rounded-full border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-elevated">
          <Pipette className="w-3 h-3 text-neutral-400 shrink-0" />
          <input
            type="color"
            value={isValidHexColor(accentColor) ? accentColor : '#0078d4'}
            onChange={(e) => handleSelect(e.target.value)}
            aria-label="Pick custom accent color"
            className="w-5 h-5 rounded-full border-0 bg-transparent p-0 cursor-pointer shrink-0"
          />
          <input
            type="text"
            value={hexInput}
            onChange={(e) => handleHexChange(e.target.value)}
            onBlur={() => setDraftHex(null)}
            maxLength={7}
            spellCheck={false}
            placeholder="#0078d4"
            aria-label="Custom accent hex code"
            className="w-16 bg-transparent text-[0.6875rem] font-mono text-neutral-800 dark:text-neutral-200 focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}

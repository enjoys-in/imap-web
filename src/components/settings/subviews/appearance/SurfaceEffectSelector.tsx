'use client';

import React from 'react';
import { Square, Layers, Sparkles, Check } from '@/components/ui/icons';
import { SurfaceEffect } from '@/lib/themes';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { cn } from '@/lib/utils';

const SURFACE_OPTIONS: readonly {
  value: SurfaceEffect;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { value: 'solid', label: 'Solid', description: 'Crisp opaque panels & maximum legibility', icon: Square },
  { value: 'mica', label: 'Fluent Mica', description: 'Accent-tinted window base, see-through chrome, soft layers', icon: Layers },
  { value: 'glass', label: 'Frosted Glass', description: 'Vivid backdrop behind blurred, translucent panels', icon: Sparkles },
];

export function SurfaceEffectSelector() {
  const surfaceEffect = useGeneralSettingsStore((s) => s.surfaceEffect || 'solid');
  const updateSettings = useGeneralSettingsStore((s) => s.updateSettings);

  return (
    <div className="space-y-3">
      <div>
        <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 text-xs">
          Surface Finish
        </h3>
        <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
          Choose solid panels, Windows 11 Mica translucency, or frosted glass chrome.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {SURFACE_OPTIONS.map((opt) => {
          const isSelected = surfaceEffect === opt.value;
          const Icon = opt.icon;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => updateSettings({ surfaceEffect: opt.value })}
              className={cn(
                'p-3 rounded-lg border text-left transition-all cursor-pointer flex items-start gap-2.5',
                isSelected
                  ? 'border-[#0078d4] bg-[#0078d4]/10 ring-1 ring-[#0078d4]'
                  : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1a1a1a] hover:border-neutral-400 dark:hover:border-neutral-700'
              )}
            >
              <div
                className={cn(
                  'w-7 h-7 rounded-md flex items-center justify-center shrink-0',
                  isSelected
                    ? 'bg-[#0078d4] text-white'
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300'
                )}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-semibold text-xs text-neutral-900 dark:text-neutral-100">
                    {opt.label}
                  </span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-[#0078d4] shrink-0" />}
                </div>
                <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block mt-0.5">
                  {opt.description}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

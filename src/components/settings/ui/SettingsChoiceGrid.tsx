'use client';

import React from 'react';
import { Check } from '@/components/ui/icons';
import { cn } from '@/lib/utils';

export interface SettingsChoice<T extends string> {
  value: T;
  label: string;
  description?: string;
  icon?: React.ComponentType<{ className?: string }>;
}

interface SettingsChoiceGridProps<T extends string> {
  options: readonly SettingsChoice<T>[];
  /** One value (radio) or several (checkboxes). */
  value: T | readonly T[];
  onSelect: (value: T) => void;
  columns?: 2 | 3 | 4;
  className?: string;
}

const COLUMNS = { 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-3', 4: 'sm:grid-cols-2 lg:grid-cols-4' } as const;

/** Selectable option cards; pass an array as `value` for multi-select. */
export function SettingsChoiceGrid<T extends string>({
  options,
  value,
  onSelect,
  columns = 2,
  className,
}: SettingsChoiceGridProps<T>) {
  const multi = Array.isArray(value);
  const selected = new Set<T>(multi ? (value as readonly T[]) : [value as T]);
  return (
    <div role={multi ? 'group' : 'radiogroup'} className={cn('grid grid-cols-1 gap-2', COLUMNS[columns], className)}>
      {options.map((opt) => {
        const isOn = selected.has(opt.value);
        const Icon = opt.icon;
        return (
          <button
            key={opt.value}
            type="button"
            role={multi ? 'checkbox' : 'radio'}
            aria-checked={isOn}
            onClick={() => onSelect(opt.value)}
            className={cn(
              'flex items-start gap-2.5 p-2.5 rounded-md border text-left transition-all cursor-pointer',
              isOn
                ? 'border-[#0078d4] bg-[#0078d4]/10 ring-1 ring-[#0078d4]'
                : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1a1a1a] hover:border-neutral-400 dark:hover:border-neutral-600'
            )}
          >
            <span
              className={cn(
                'mt-0.5 w-4 h-4 shrink-0 flex items-center justify-center border',
                multi ? 'rounded' : 'rounded-full',
                isOn ? 'bg-[#0078d4] border-[#0078d4] text-white' : 'border-neutral-400 dark:border-neutral-600'
              )}
            >
              {isOn && <Check className="w-3 h-3 stroke-[3]" />}
            </span>
            {Icon && <Icon className="w-4 h-4 mt-0.5 shrink-0 text-neutral-500 dark:text-neutral-400" />}
            <span className="min-w-0">
              <span className="text-xs font-medium text-neutral-800 dark:text-neutral-200 block">{opt.label}</span>
              {opt.description && (
                <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block mt-0.5 leading-tight">
                  {opt.description}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

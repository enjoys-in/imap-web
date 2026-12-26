'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export function ToolsEmptyState({ icon: Icon, title, hint }: { icon: React.ComponentType<{ className?: string }>; title: string; hint: string }) {
  return (
    <div className="py-12 flex flex-col items-center text-center gap-2 text-neutral-500 dark:text-neutral-400">
      <Icon className="w-8 h-8 text-neutral-300 dark:text-neutral-600" />
      <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">{title}</p>
      <p className="text-[0.6875rem] max-w-xs">{hint}</p>
    </div>
  );
}

interface ToolsRowProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  meta?: React.ReactNode;
  /** Buttons on the right. */
  actions?: React.ReactNode;
  /** Extra content under the row, e.g. an inline picker. */
  children?: React.ReactNode;
  tone?: 'default' | 'warning';
}

export function ToolsRow({ title, subtitle, meta, actions, children, tone = 'default' }: ToolsRowProps) {
  return (
    <div
      className={cn(
        'p-3 rounded-lg border space-y-2',
        tone === 'warning'
          ? 'border-amber-300/70 dark:border-amber-800/60 bg-amber-50/60 dark:bg-amber-950/20'
          : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-surface'
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">{title}</p>
          {subtitle && <p className="text-[0.6875rem] text-neutral-500 dark:text-neutral-400 truncate mt-0.5">{subtitle}</p>}
          {meta && <div className="text-[0.625rem] text-neutral-500 dark:text-neutral-400 mt-1 flex flex-wrap gap-x-3 gap-y-0.5">{meta}</div>}
        </div>
        {actions && <div className="flex items-center gap-1 shrink-0">{actions}</div>}
      </div>
      {children}
    </div>
  );
}

export const TOOL_BUTTON =
  'h-7 px-2 rounded-md text-[0.6875rem] font-medium flex items-center gap-1 cursor-pointer transition-colors border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-hover text-neutral-700 dark:text-neutral-200 disabled:opacity-50';
export const TOOL_BUTTON_PRIMARY =
  'h-7 px-2 rounded-md text-[0.6875rem] font-semibold flex items-center gap-1 cursor-pointer transition-colors bg-accent hover:bg-accent-hover text-white disabled:opacity-50';

'use client';

import React from 'react';
import { RotateCcw, Save } from '@/components/ui/icons';
import { cn } from '@/lib/utils';

interface SettingsPageProps {
  title: string;
  description?: string;
  /** Shows a Save button; disabled until `isDirty`. Omit for pages that apply instantly. */
  onSave?: () => void;
  onDiscard?: () => void;
  isDirty?: boolean;
  /** Extra header controls, rendered before Save. */
  actions?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

/** Standard settings page: header with title, description and Save, then the cards. */
export function SettingsPage({
  title,
  description,
  onSave,
  onDiscard,
  isDirty = false,
  actions,
  className,
  children,
}: SettingsPageProps) {
  return (
    <div className={cn('animate-page max-w-4xl space-y-6 pb-12 text-xs text-neutral-800 dark:text-neutral-200', className)}>
      <header className="pb-3 border-b border-neutral-200 dark:border-line flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-white">{title}</h2>
          {description && <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">{description}</p>}
        </div>
        {(actions || onSave) && (
          <div className="flex items-center gap-2 shrink-0">
            {actions}
            {onSave && onDiscard && isDirty && (
              <button
                type="button"
                onClick={onDiscard}
                className="h-8 px-3 rounded border border-neutral-300 dark:border-neutral-700 text-xs font-medium flex items-center gap-1.5 cursor-pointer hover:bg-neutral-100 dark:hover:bg-hover"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Discard</span>
              </button>
            )}
            {onSave && (
              <button
                type="button"
                onClick={onSave}
                disabled={!isDirty}
                className="h-8 px-4 bg-accent hover:bg-accent-hover text-white text-xs font-semibold rounded flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isDirty ? 'Save' : 'Saved'}</span>
              </button>
            )}
          </div>
        )}
      </header>
      {children}
    </div>
  );
}

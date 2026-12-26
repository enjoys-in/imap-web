'use client';

import React from 'react';
import { cn } from '@/lib/utils';

interface SettingsCardProps {
  title?: string;
  description?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  /** Controls on the right of the card title. */
  actions?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

/** A bordered group of related settings; rows inside are separated by dividers. */
export function SettingsCard({ title, description, icon: Icon, actions, className, children }: SettingsCardProps) {
  return (
    <section
      data-ui="appearance-card"
      className={cn(
        'p-5 border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-surface shadow-xs space-y-4',
        className
      )}
    >
      {(title || actions) && (
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title && (
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                {Icon && <Icon className="w-4 h-4 text-accent-fg" />}
                <span>{title}</span>
              </h3>
            )}
            {description && <p className="text-[0.6875rem] text-neutral-500 dark:text-neutral-400 mt-0.5">{description}</p>}
          </div>
          {actions && <div className="shrink-0 flex items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className="divide-y divide-neutral-200 dark:divide-neutral-800 [&>*]:py-3 [&>*:first-child]:pt-0 [&>*:last-child]:pb-0">
        {children}
      </div>
    </section>
  );
}

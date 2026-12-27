'use client';

import React from 'react';
import { cn } from '@/lib/utils';

interface SidebarNavRowProps {
  icon: React.ComponentType<{ className?: string }>;
  iconClassName?: string;
  label: string;
  count?: number;
  /** Dot shown when something needs a look (e.g. overdue follow-ups). */
  attention?: boolean;
  onClick: () => void;
}

/** A compact sidebar entry with an icon, label and optional count badge. */
export function SidebarNavRow({ icon: Icon, iconClassName, label, count = 0, attention = false, onClick }: SidebarNavRowProps) {
  return (
    <button
      type="button"
      data-ui="nav-row"
      onClick={onClick}
      className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200/70 dark:hover:bg-hover cursor-pointer"
    >
      <span className="flex items-center gap-2 truncate">
        <Icon className={cn('w-3.5 h-3.5', iconClassName)} />
        <span className="truncate">{label}</span>
        {attention && <span className="w-1.5 h-1.5 rounded-full bg-accent" aria-label="New" />}
      </span>
      {count > 0 && (
        <span className="text-[0.625rem] font-semibold px-1.5 rounded-full bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
          {count}
        </span>
      )}
    </button>
  );
}

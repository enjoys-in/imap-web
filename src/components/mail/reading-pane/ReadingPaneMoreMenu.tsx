'use client';

import React, { useState } from 'react';
import { MoreHorizontal } from '@/components/ui/icons';
import { cn } from '@/lib/utils';

export interface MoreMenuItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  onSelect: () => void;
  tone?: 'default' | 'danger';
  hidden?: boolean;
  /** Draw a separator above this item. */
  divider?: boolean;
  /** Only on phones, where the header has no room for this action's own button. */
  mobileOnly?: boolean;
}

/** The reading pane's "More actions" dropdown, built from a list of items. */
export function ReadingPaneMoreMenu({ items }: { items: MoreMenuItem[] }) {
  const [isOpen, setIsOpen] = useState(false);
  const visible = items.filter((i) => !i.hidden);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        className="p-1.5 hover:bg-neutral-100 dark:hover:bg-hover rounded transition-colors cursor-pointer"
        title="More actions"
      >
        <MoreHorizontal className="w-4 h-4" />
      </button>
      {isOpen && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setIsOpen(false)} />
          <div role="menu" className="absolute right-0 top-full mt-1 w-60 bg-white dark:bg-elevated border border-neutral-200 dark:border-line-strong rounded-md shadow-2xl py-1 z-40 text-xs">
            {visible.map(({ id, label, icon: Icon, onSelect, tone, divider, mobileOnly }) => (
              <React.Fragment key={id}>
                {divider && <div className={cn('my-1 border-t border-neutral-200 dark:border-neutral-700', mobileOnly && 'md:hidden')} />}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsOpen(false);
                    onSelect();
                  }}
                  className={cn(
                    'w-full px-3 py-1.5 text-left flex items-center gap-2 cursor-pointer',
                    mobileOnly && 'md:hidden',
                    tone === 'danger'
                      ? 'text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40'
                      : 'text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-hover'
                  )}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{label}</span>
                </button>
              </React.Fragment>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

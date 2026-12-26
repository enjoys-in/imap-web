'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Clock } from '@/components/ui/icons';
import type { MailMessageMetadata } from '@/types';
import { snoozeMessages } from '@/lib/snoozeActions';
import { SnoozeOptions } from './snooze/SnoozeOptions';

interface SnoozeMenuProps {
  email: MailMessageMetadata;
  trigger?: React.ReactNode;
}

/** Snooze dropdown for one message (reading pane header). */
export function SnoozeMenu({ email, trigger }: SnoozeMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setIsOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [isOpen]);

  const pick = (until: Date) => {
    setIsOpen(false);
    void snoozeMessages([email], until);
  };

  return (
    <div ref={menuRef} className="relative inline-block">
      <div onClick={() => setIsOpen((v) => !v)}>
        {trigger || (
          <button
            type="button"
            className="h-7 px-2 rounded flex items-center gap-1.5 transition-colors text-xs text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-800 cursor-pointer"
            title="Snooze / Remind me later"
          >
            <Clock className="w-3.5 h-3.5 text-amber-500" />
            <span className="hidden sm:inline">Snooze</span>
          </button>
        )}
      </div>

      {isOpen && (
        <div className="absolute right-0 top-full mt-1 w-64 bg-white dark:bg-[#222222] border border-neutral-200 dark:border-neutral-700 rounded-lg shadow-xl py-1 z-50">
          <div className="px-3 py-1.5 font-semibold text-[11px] text-neutral-400 uppercase tracking-wider border-b border-neutral-100 dark:border-neutral-800">
            Snooze until...
          </div>
          <SnoozeOptions onPick={pick} />
        </div>
      )}
    </div>
  );
}

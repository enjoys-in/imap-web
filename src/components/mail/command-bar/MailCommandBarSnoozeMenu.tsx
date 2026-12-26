'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Clock, ChevronDown } from '@/components/ui/icons';
import { dispatchMailAction } from '@/lib/events/mailActionEvents';
import { useAnchoredPosition } from '@/hooks/useAnchoredPosition';
import { SnoozeOptions } from '../snooze/SnoozeOptions';
import { cn } from '@/lib/utils';

const DROPDOWN_WIDTH = 248;

interface MailCommandBarSnoozeMenuProps {
  enabled: boolean;
  className?: string;
  isOverflowItem?: boolean;
  onItemExecuted?: () => void;
}

/** Command-bar Snooze button (or overflow row) for the selected / open messages. */
export function MailCommandBarSnoozeMenu({ enabled, className, isOverflowItem = false, onItemExecuted }: MailCommandBarSnoozeMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { anchorRef, menuStyle, measure } = useAnchoredPosition<HTMLButtonElement>({ width: DROPDOWN_WIDTH, isOpen });

  useEffect(() => {
    if (!isOpen) return;
    const onDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setIsOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [isOpen]);

  const pick = (until: Date) => {
    setIsOpen(false);
    dispatchMailAction({ action: 'snooze', snoozeUntil: until.toISOString() });
    onItemExecuted?.();
  };

  if (isOverflowItem) {
    return (
      <div ref={containerRef} className="relative w-full">
        <button
          type="button"
          disabled={!enabled}
          onClick={() => setIsOpen((v) => !v)}
          className={cn(
            'w-full flex items-center justify-between px-3 py-1.5 text-xs text-left transition-colors cursor-pointer',
            enabled
              ? 'hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200'
              : 'opacity-40 text-neutral-400 cursor-not-allowed'
          )}
        >
          <span className="flex items-center gap-2">
            <Clock className={cn('w-3.5 h-3.5', enabled ? 'text-amber-500' : 'text-neutral-400')} />
            <span>Snooze until...</span>
          </span>
          <ChevronDown className="w-3 h-3 opacity-60" />
        </button>
        {isOpen && enabled && (
          <div className="pl-4 pr-1 py-1 bg-neutral-50 dark:bg-[#1a1a1a] border-y border-neutral-200 dark:border-neutral-800">
            <SnoozeOptions onPick={pick} dense />
          </div>
        )}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        ref={anchorRef}
        type="button"
        disabled={!enabled}
        onClick={() => {
          if (!isOpen) measure();
          setIsOpen((v) => !v);
        }}
        className={cn(
          'h-7 px-2 rounded flex items-center gap-1.5 transition-colors text-xs whitespace-nowrap select-none',
          enabled
            ? 'hover:bg-neutral-200 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 cursor-pointer active:scale-95'
            : 'opacity-35 text-neutral-400 dark:text-neutral-500 cursor-not-allowed pointer-events-none',
          className
        )}
        title={enabled ? 'Snooze / Remind me later' : 'Select an email'}
      >
        <Clock className={cn('w-3.5 h-3.5', enabled ? 'text-amber-500' : 'text-neutral-400')} />
        <span>Snooze</span>
      </button>

      {isOpen && enabled && (
        <div
          style={menuStyle}
          className="bg-white dark:bg-[#252525] border border-neutral-200 dark:border-neutral-700 rounded-lg shadow-xl py-1 z-50"
        >
          <div className="px-3 py-1.5 font-semibold text-[10px] text-neutral-400 uppercase tracking-wider border-b border-neutral-100 dark:border-neutral-800">
            Snooze until...
          </div>
          <SnoozeOptions onPick={pick} />
        </div>
      )}
    </div>
  );
}

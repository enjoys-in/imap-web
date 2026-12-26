'use client';

import React, { useCallback, useRef, useState } from 'react';
import { Download, ChevronDown } from '@/components/ui/icons';
import { useBulkExportStore } from '@/stores/useBulkExportStore';
import { useAnchoredPosition } from '@/hooks/useAnchoredPosition';
import type { ExportFormat } from '@/lib/export';
import { cn } from '@/lib/utils';
import { useDismissOnOutsideClick } from './useDismissOnOutsideClick';
import { useExportSources } from './useExportSources';

const MENU_WIDTH = 260;
const FORMATS: { id: ExportFormat; label: string; title: string }[] = [
  { id: 'mbox', label: '.mbox', title: 'One mbox file (Thunderbird, Apple Mail, mutt)' },
  { id: 'zip', label: '.zip of .eml', title: 'A zip archive with one .eml file per message' },
];

/** "Export" dropdown: back up the folder, the selection or search results as .mbox or .zip. */
export function MailCommandBarExportMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { anchorRef, menuStyle, measure } = useAnchoredPosition<HTMLButtonElement>({ width: MENU_WIDTH, isOpen });
  const running = useBulkExportStore((s) => s.job !== null);
  const start = useBulkExportStore((s) => s.start);
  const options = useExportSources();
  const close = useCallback(() => setIsOpen(false), []);
  useDismissOnOutsideClick(containerRef, isOpen, close);

  const toggle = () => {
    if (!isOpen) measure();
    setIsOpen((v) => !v);
  };

  return (
    <div ref={containerRef} className="relative inline-block shrink-0">
      <button
        ref={anchorRef}
        type="button"
        onClick={toggle}
        disabled={running}
        title={running ? 'An export is running' : 'Export messages'}
        className="h-7 px-2 rounded flex items-center gap-1.5 text-xs whitespace-nowrap hover:bg-neutral-200 dark:hover:bg-neutral-800 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <Download className="w-3.5 h-3.5" />
        <span className="hidden lg:inline">Export</span>
        <ChevronDown className="w-3 h-3 opacity-60" />
      </button>

      {isOpen && (
        <div
          style={menuStyle}
          role="menu"
          className="bg-white dark:bg-[#252525] border border-neutral-200 dark:border-neutral-700 rounded-lg shadow-xl py-1 z-50 text-xs animate-in fade-in zoom-in-95 duration-100"
        >
          <div className="px-3 py-1 font-semibold text-[10px] text-neutral-400 uppercase tracking-wider border-b border-neutral-100 dark:border-neutral-800">
            Export with bodies
          </div>
          {options.map((option) => (
            <div key={option.id} className={cn('px-3 py-2', !option.source && 'opacity-45')}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-medium text-neutral-800 dark:text-neutral-200 truncate">{option.label}</span>
                <span className="text-[10px] text-neutral-500 shrink-0">{option.hint}</span>
              </div>
              <div className="flex gap-1.5 mt-1.5">
                {FORMATS.map((format) => (
                  <button
                    key={format.id}
                    type="button"
                    role="menuitem"
                    disabled={!option.source}
                    title={format.title}
                    onClick={() => {
                      if (!option.source) return;
                      close();
                      void start(option.source, format.id);
                    }}
                    className="flex-1 px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 hover:bg-[#0078d4] hover:text-white hover:border-[#0078d4] cursor-pointer disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-inherit"
                  >
                    {format.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

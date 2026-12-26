'use client';

import React from 'react';
import { Loader2, Slash } from '@/components/ui/icons';
import type { SlashSnippet } from '@/lib/compose/slashSnippets';
import { cn } from '@/lib/utils';

interface ComposeSlashMenuProps {
  matches: SlashSnippet[];
  highlight: number;
  busy: boolean;
  onHover: (index: number) => void;
  onPick: (snippet: SlashSnippet) => void;
}

/** Suggestions for a "/word" typed in the compose body. */
export function ComposeSlashMenu({ matches, highlight, busy, onHover, onPick }: ComposeSlashMenuProps) {
  return (
    <div
      role="listbox"
      className="absolute left-3 bottom-3 z-30 w-72 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] shadow-xl py-1 text-xs"
    >
      <div className="px-3 py-1 flex items-center justify-between text-[10px] uppercase tracking-wider text-neutral-400">
        <span>Snippets</span>
        {busy ? <Loader2 className="w-3 h-3 animate-spin" /> : <span>↑↓ · Enter</span>}
      </div>
      {matches.map((snippet, index) => (
        <button
          key={snippet.trigger}
          type="button"
          role="option"
          aria-selected={index === highlight}
          onMouseEnter={() => onHover(index)}
          // Keep focus in the textarea so the caret position survives.
          onMouseDown={(e) => {
            e.preventDefault();
            onPick(snippet);
          }}
          className={cn(
            'w-full px-3 py-1.5 flex items-start gap-2 text-left cursor-pointer',
            index === highlight ? 'bg-[#0078d4]/10' : 'hover:bg-neutral-100 dark:hover:bg-neutral-800'
          )}
        >
          <Slash className="w-3.5 h-3.5 mt-0.5 text-[#0078d4] shrink-0" />
          <span className="min-w-0">
            <span className="block font-medium text-neutral-800 dark:text-neutral-200">
              /{snippet.trigger} <span className="font-normal text-neutral-500">— {snippet.label}</span>
            </span>
            <span className="block text-[11px] text-neutral-500 dark:text-neutral-400 truncate">{snippet.description}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
